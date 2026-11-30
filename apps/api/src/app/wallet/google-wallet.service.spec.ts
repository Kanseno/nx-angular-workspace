import {
  BadGatewayException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import type { MerchantsService } from '../merchants/merchants.service';
import { CardsRepository } from '../stamps/cards.repository';
import { StampsService } from '../stamps/stamps.service';
import { GoogleWalletClient, GoogleWalletError } from './google-wallet.client';
import type { WalletResource } from './google-wallet-payloads';
import { GoogleWalletService } from './google-wallet.service';
import { SAVE_URL_PREFIX } from './save-link';
import type { WalletConfig } from './wallet-config';
import { TEST_MERCHANT, testKeyPair, testWalletConfig } from './wallet-testing';

const UNKNOWN_UUID = '00000000-0000-4000-8000-000000000000';
const { privateKey } = testKeyPair();

class FakeClient extends GoogleWalletClient {
  readonly upsertClass = vi.fn<(body: WalletResource) => Promise<void>>(() =>
    Promise.resolve(),
  );
  readonly upsertObject = vi.fn<(body: WalletResource) => Promise<void>>(() =>
    Promise.resolve(),
  );
  readonly patchObject = vi.fn<
    (id: string, body: WalletResource) => Promise<void>
  >(() => Promise.resolve());
}

function balance(body: WalletResource | undefined): unknown {
  return (body?.['loyaltyPoints'] as { balance: { string: string } })?.balance
    .string;
}

describe('GoogleWalletService', () => {
  let db: DatabaseSync;
  let cards: CardsRepository;
  let stamps: StampsService;
  let client: FakeClient;
  let warn: ReturnType<typeof vi.spyOn>;

  const merchants = {
    getActive: (id: string) => {
      if (id !== TEST_MERCHANT.id) {
        throw new NotFoundException();
      }
      return TEST_MERCHANT;
    },
  } as unknown as MerchantsService;

  function service(
    config: WalletConfig | null = testWalletConfig(privateKey),
  ): GoogleWalletService {
    const wallet = new GoogleWalletService(
      config,
      client,
      merchants,
      cards,
      stamps,
    );
    wallet.onModuleInit();
    return wallet;
  }

  function newCard(count = 2): string {
    return stamps.redeem(stamps.createCode(count).code).card.token;
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    cards = new CardsRepository(db);
    stamps = new StampsService(merchants, cards);
    client = new FakeClient();
    warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    db.close();
  });

  it('crée le modèle et la carte Google, marque la carte et renvoie le lien', async () => {
    const wallet = service();
    const token = newCard(2);

    const url = await wallet.createSaveLink(token);

    expect(url.startsWith(SAVE_URL_PREFIX)).toBe(true);
    expect(client.upsertClass).toHaveBeenCalledOnce();
    expect(client.upsertObject).toHaveBeenCalledOnce();
    expect(balance(client.upsertObject.mock.calls[0]?.[0])).toBe('2 / 10');
    expect(cards.find(token)?.googleWallet).toBe(true);
  });

  it('est idempotent : deux appels donnent le même lien', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    const wallet = service();
    const token = newCard();

    const first = await wallet.createSaveLink(token);
    const second = await wallet.createSaveLink(token);

    expect(second).toBe(first);
  });

  it('503 quand Google Wallet est désactivé', async () => {
    await expect(service(null).createSaveLink(newCard())).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('404 pour une carte inconnue', async () => {
    await expect(service().createSaveLink(UNKNOWN_UUID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('502 quand Google répond une erreur, sans marquer la carte', async () => {
    client.upsertObject.mockRejectedValue(
      new GoogleWalletError(500, 'POST loyaltyObject'),
    );
    const token = newCard();

    await expect(service().createSaveLink(token)).rejects.toThrow(
      BadGatewayException,
    );
    expect(cards.find(token)?.googleWallet).toBe(false);
  });

  it('met à jour la carte Google après un redeem', async () => {
    const wallet = service();
    const token = newCard(2);
    await wallet.createSaveLink(token);

    stamps.redeem(stamps.createCode(3).code, token);
    await flush();

    expect(client.patchObject).toHaveBeenCalledOnce();
    const [id, body] = client.patchObject.mock.calls[0] ?? [];
    expect(id).toBe(`3388000000000000000.${token}`);
    expect(balance(body)).toBe('5 / 10');
  });

  it("ne touche pas Google pour une carte qui n'y est pas", async () => {
    service();

    stamps.redeem(stamps.createCode(3).code, newCard(2));
    await flush();

    expect(client.patchObject).not.toHaveBeenCalled();
  });

  it('un redeem répond même si Google ne répond jamais', async () => {
    const wallet = service();
    const token = newCard(2);
    await wallet.createSaveLink(token);
    client.patchObject.mockReturnValue(new Promise<void>(() => undefined));

    const result = stamps.redeem(stamps.createCode(1).code, token);
    await flush();

    expect(result.card.stamps).toBe(3);
    expect(client.patchObject).toHaveBeenCalledOnce();
  });

  it("un redeem répond quand Google échoue, et l'erreur est loggée", async () => {
    const wallet = service();
    const token = newCard(2);
    await wallet.createSaveLink(token);
    client.patchObject.mockRejectedValue(
      new GoogleWalletError(503, 'PATCH loyaltyObject'),
    );

    const result = stamps.redeem(stamps.createCode(1).code, token);
    await flush();

    expect(result.added).toBe(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Google Wallet card update failed'),
    );
  });

  it('au démarrage, met à jour le modèle puis chaque carte Google', async () => {
    const wallet = service();
    const first = newCard(2);
    const second = newCard(4);
    newCard(1);
    cards.markGoogleWallet(first);
    cards.markGoogleWallet(second);

    await wallet.refreshAll();

    expect(client.upsertClass).toHaveBeenCalledOnce();
    expect(client.upsertObject.mock.calls.map(([body]) => body.id)).toEqual([
      `3388000000000000000.${first}`,
      `3388000000000000000.${second}`,
    ]);
  });

  it('le démarrage ne lève jamais quand Google est injoignable', async () => {
    client.upsertClass.mockRejectedValue(new TypeError('fetch failed'));
    const wallet = service();

    expect(() => wallet.onApplicationBootstrap()).not.toThrow();
    await expect(wallet.refreshAll()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it("une carte Google en échec au démarrage n'empêche pas les suivantes", async () => {
    const wallet = service();
    const first = newCard(2);
    const second = newCard(3);
    cards.markGoogleWallet(first);
    cards.markGoogleWallet(second);
    client.upsertObject.mockRejectedValueOnce(
      new GoogleWalletError(500, 'POST loyaltyObject'),
    );

    await wallet.refreshAll();

    expect(client.upsertObject).toHaveBeenCalledTimes(2);
  });

  it('désactivé : ni abonnement ni appel au démarrage', async () => {
    const wallet = service(null);
    const token = newCard(2);
    cards.markGoogleWallet(token);

    await wallet.refreshAll();
    stamps.redeem(stamps.createCode(1).code, token);
    await flush();

    expect(client.upsertClass).not.toHaveBeenCalled();
    expect(client.patchObject).not.toHaveBeenCalled();
  });
});

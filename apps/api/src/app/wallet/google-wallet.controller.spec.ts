import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import type { RedeemResultDto, StampCodeDto } from '../stamps/stamps.dto';
import { DATA_DIR } from '../storage/data-dir';
import { temporaryDataDir } from '../storage/testing';
import { GoogleWalletClient } from './google-wallet.client';
import type { GoogleWalletSaveLinkDto } from './google-wallet.dto';
import { SAVE_URL_PREFIX } from './save-link';
import { WALLET_CONFIG, type WalletConfig } from './wallet-config';
import { testKeyPair, testWalletConfig } from './wallet-testing';

const { privateKey } = testKeyPair();

const fakeClient: GoogleWalletClient = {
  upsertClass: () => Promise.resolve(),
  upsertObject: () => Promise.resolve(),
  patchObject: () => Promise.resolve(),
};

describe('Google Wallet HTTP API', () => {
  let app: INestApplication<App>;

  async function start(config: WalletConfig | null): Promise<void> {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DATA_DIR)
      .useValue(temporaryDataDir())
      .overrideProvider(WALLET_CONFIG)
      .useValue(config)
      .overrideProvider(GoogleWalletClient)
      .useValue(fakeClient)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  }

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  const http = () => request(app.getHttpServer());

  async function newCard(): Promise<string> {
    const code = (
      await http().post('/api/stamp-codes').send({ stamps: 2 }).expect(201)
    ).body as StampCodeDto;
    const redeemed = (
      await http()
        .post(`/api/stamp-codes/${code.code}/redeem`)
        .send({})
        .expect(200)
    ).body as RedeemResultDto;
    return redeemed.card.token;
  }

  it('201 avec le lien d’ajout', async () => {
    await start(testWalletConfig(privateKey));
    const token = await newCard();

    const { body } = await http()
      .post(`/api/cards/${token}/google-wallet`)
      .expect(201);

    expect((body as GoogleWalletSaveLinkDto).saveUrl).toMatch(
      new RegExp(`^${SAVE_URL_PREFIX.replaceAll('.', '\\.')}`),
    );
  });

  it('400 pour un token non UUID, 404 pour une carte inconnue', async () => {
    await start(testWalletConfig(privateKey));

    await http().post('/api/cards/not-a-uuid/google-wallet').expect(400);
    await http()
      .post('/api/cards/00000000-0000-4000-8000-000000000000/google-wallet')
      .expect(404);
  });

  it('503 sans configuration', async () => {
    await start(null);
    const token = await newCard();

    await http().post(`/api/cards/${token}/google-wallet`).expect(503);
  });
});

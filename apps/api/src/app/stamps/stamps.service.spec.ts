import {
  ConflictException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import type { MerchantRecord } from '../merchants/merchant.model';
import type { MerchantsService } from '../merchants/merchants.service';
import { DEMO_MERCHANT_ID } from './demo-merchant';
import { CardRecord, CardsRepository } from './cards.repository';
import { StampsService } from './stamps.service';

const UNKNOWN_UUID = '00000000-0000-4000-8000-000000000000';
const NOW = new Date('2026-11-29T12:00:00.000Z');

describe('StampsService', () => {
  let active: boolean;
  let service: StampsService;
  let db: DatabaseSync;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    active = true;
    const merchants: Pick<MerchantsService, 'getActive'> = {
      getActive: (id: string) => {
        if (!active || id !== DEMO_MERCHANT_ID) {
          throw new NotFoundException();
        }
        return { id, stampsRequired: 10 } as MerchantRecord;
      },
    };
    db = new DatabaseSync(':memory:');
    service = new StampsService(
      merchants as MerchantsService,
      new CardsRepository(db),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    db.close();
  });

  /** A card at `stamps`, built by redeeming codes. */
  function cardWith(stamps: number): string {
    let token: string | undefined;
    for (let left = stamps; left > 0; left -= Math.min(left, 5)) {
      token = service.redeem(service.createCode(Math.min(left, 5)).code, token)
        .card.token;
    }
    if (!token) {
      throw new Error('stamps must be > 0');
    }
    return token;
  }

  it('crée un code pending de 2 coches qui expire dans 5 min', () => {
    const code = service.createCode(2);

    expect(code).toMatchObject({
      merchantId: DEMO_MERCHANT_ID,
      stamps: 2,
      status: 'pending',
    });
    expect(Date.parse(code.expiresAt)).toBe(NOW.getTime() + 300_000);
  });

  it('crédite une nouvelle carte puis refuse un second redeem', () => {
    const { code } = service.createCode(2);

    const first = service.redeem(code);

    expect(first.added).toBe(2);
    expect(first.card).toMatchObject({
      merchantId: DEMO_MERCHANT_ID,
      stamps: 2,
    });
    expect(() => service.redeem(code)).toThrow(ConflictException);
    expect(() => service.redeem(code, first.card.token)).toThrow(
      ConflictException,
    );
    expect(service.getCode(code).status).toBe('redeemed');
    expect(service.getCard(first.card.token).stamps).toBe(2);
  });

  it('réutilise la carte du cardToken', () => {
    const first = service.redeem(service.createCode(2).code);
    const second = service.redeem(service.createCode(2).code, first.card.token);

    expect(second.card.token).toBe(first.card.token);
    expect(second.card.stamps).toBe(4);
  });

  it('crée une nouvelle carte si le cardToken est inconnu', () => {
    const result = service.redeem(service.createCode(2).code, UNKNOWN_UUID);

    expect(result.card.token).not.toBe(UNKNOWN_UUID);
    expect(result.card.stamps).toBe(2);
  });

  it('plafonne à stampsRequired', () => {
    const token = cardWith(9);

    const capped = service.redeem(service.createCode(3).code, token);
    expect(capped.added).toBe(1);
    expect(capped.card.stamps).toBe(10);

    const { code } = service.createCode(2);
    const full = service.redeem(code, token);
    expect(full.added).toBe(0);
    expect(full.card.stamps).toBe(10);
    expect(service.getCode(code).status).toBe('redeemed');
  });

  it('refuse un code expiré', () => {
    const { code } = service.createCode(2);

    vi.advanceTimersByTime(300_000 + 1);

    expect(service.getCode(code).status).toBe('expired');
    expect(() => service.redeem(code)).toThrow(GoneException);
  });

  it('404 sur code ou carte inconnus', () => {
    expect(() => service.getCode(UNKNOWN_UUID)).toThrow(NotFoundException);
    expect(() => service.redeem(UNKNOWN_UUID)).toThrow(NotFoundException);
    expect(() => service.getCard(UNKNOWN_UUID)).toThrow(NotFoundException);
  });

  it('404 si le restaurant de démo est inactif', () => {
    const { code } = service.createCode(2);
    active = false;

    expect(() => service.createCode(2)).toThrow(NotFoundException);
    expect(() => service.redeem(code)).toThrow(NotFoundException);
    expect(service.getCode(code).status).toBe('pending');
  });

  it('émet credited$ avec la carte créditée', () => {
    const emitted: CardRecord[] = [];
    service.credited$.subscribe((card) => emitted.push(card));

    const result = service.redeem(service.createCode(2).code);

    expect(emitted).toEqual([
      {
        token: result.card.token,
        merchantId: DEMO_MERCHANT_ID,
        stamps: 2,
        googleWallet: false,
      },
    ]);
  });

  it("n'émet pas credited$ quand added vaut 0", () => {
    const token = cardWith(10);
    const emitted: CardRecord[] = [];
    service.credited$.subscribe((card) => emitted.push(card));

    const full = service.redeem(service.createCode(2).code, token);

    expect(full.added).toBe(0);
    expect(emitted).toEqual([]);
  });

  it('relit la carte depuis la base', () => {
    const { card } = service.redeem(service.createCode(3).code);
    const again = new StampsService(
      {
        getActive: () => ({}) as MerchantRecord,
      } as unknown as MerchantsService,
      new CardsRepository(db),
    );

    expect(again.getCard(card.token)).toEqual(card);
  });
});

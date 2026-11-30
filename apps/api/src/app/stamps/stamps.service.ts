import {
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Observable, Subject } from 'rxjs';
import { MerchantsService } from '../merchants/merchants.service';
import { CardRecord, CardsRepository } from './cards.repository';
import { DEMO_MERCHANT_ID, STAMP_CODE_TTL_MS } from './demo-merchant';
import type { CardDto, RedeemResultDto, StampCodeDto } from './stamps.dto';

interface StampCodeRecord {
  code: string;
  merchantId: string;
  stamps: number;
  /** Epoch milliseconds. */
  expiresAt: number;
  redeemed: boolean;
  cardToken?: string;
}

/**
 * One-time stamp codes (in memory, short-lived) and customer cards (SQLite).
 * Every method is synchronous so checking and consuming a code cannot interleave.
 */
@Injectable()
export class StampsService {
  private readonly codes = new Map<string, StampCodeRecord>();
  private readonly credited = new Subject<CardRecord>();

  /** Emits the card after every redeem that added stamps. */
  readonly credited$: Observable<CardRecord> = this.credited.asObservable();

  constructor(
    private readonly merchants: MerchantsService,
    private readonly cards: CardsRepository,
  ) {}

  createCode(stamps: number): StampCodeDto {
    this.merchants.getActive(DEMO_MERCHANT_ID);
    const record: StampCodeRecord = {
      code: randomUUID(),
      merchantId: DEMO_MERCHANT_ID,
      stamps,
      expiresAt: Date.now() + STAMP_CODE_TTL_MS,
      redeemed: false,
    };
    this.codes.set(record.code, record);
    return toStampCodeDto(record);
  }

  getCode(code: string): StampCodeDto {
    return toStampCodeDto(this.findCode(code));
  }

  redeem(code: string, cardToken?: string): RedeemResultDto {
    const record = this.findCode(code);
    if (record.redeemed) {
      throw new ConflictException('Stamp code already used');
    }
    if (isExpired(record)) {
      throw new GoneException('Stamp code expired');
    }
    const { stampsRequired } = this.merchants.getActive(record.merchantId);
    const current = this.cardFor(record.merchantId, cardToken);
    const added = Math.max(
      0,
      Math.min(record.stamps, stampsRequired - current.stamps),
    );
    const card: CardRecord = { ...current, stamps: current.stamps + added };
    this.cards.save(card);
    this.codes.set(record.code, {
      ...record,
      redeemed: true,
      cardToken: card.token,
    });
    if (added > 0) {
      this.credited.next({ ...card });
    }
    return { card: toCardDto(card), added };
  }

  getCard(token: string): CardDto {
    const card = this.cards.find(token);
    if (!card) {
      throw new NotFoundException('Card not found');
    }
    return toCardDto(card);
  }

  private findCode(code: string): StampCodeRecord {
    const record = this.codes.get(code);
    if (!record) {
      throw new NotFoundException('Stamp code not found');
    }
    return record;
  }

  /** The customer's card for this merchant, or a new empty one. */
  private cardFor(merchantId: string, token?: string): CardRecord {
    const existing = token ? this.cards.find(token) : null;
    if (existing?.merchantId === merchantId) {
      return existing;
    }
    return { token: randomUUID(), merchantId, stamps: 0, googleWallet: false };
  }
}

function toCardDto(card: CardRecord): CardDto {
  return {
    token: card.token,
    merchantId: card.merchantId,
    stamps: card.stamps,
  };
}

function isExpired(record: StampCodeRecord): boolean {
  return !record.redeemed && Date.now() > record.expiresAt;
}

function toStampCodeDto(record: StampCodeRecord): StampCodeDto {
  return {
    code: record.code,
    merchantId: record.merchantId,
    stamps: record.stamps,
    expiresAt: new Date(record.expiresAt).toISOString(),
    status: record.redeemed
      ? 'redeemed'
      : isExpired(record)
        ? 'expired'
        : 'pending',
  };
}

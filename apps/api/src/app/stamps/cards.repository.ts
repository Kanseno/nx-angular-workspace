import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import { MERCHANTS_DB } from '../merchants/merchants.tokens';

/** A customer card, as stored in the `cards` table. */
export interface CardRecord {
  token: string;
  merchantId: string;
  stamps: number;
  /** A Google Wallet card was created for it. */
  googleWallet: boolean;
}

interface CardRow {
  token: string;
  merchant_id: string;
  stamps: number;
  google_wallet: number;
}

const COLUMNS = 'token, merchant_id, stamps, google_wallet';

function toRecord(row: CardRow): CardRecord {
  return {
    token: row.token,
    merchantId: row.merchant_id,
    stamps: row.stamps,
    googleWallet: row.google_wallet === 1,
  };
}

/** SQL access to the `cards` table. Synchronous, like `node:sqlite`. */
@Injectable()
export class CardsRepository {
  constructor(@Inject(MERCHANTS_DB) private readonly db: DatabaseSync) {
    db.exec(`CREATE TABLE IF NOT EXISTS cards (
      token TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      stamps INTEGER NOT NULL,
      google_wallet INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`);
  }

  find(token: string): CardRecord | null {
    const row = this.db
      .prepare(`SELECT ${COLUMNS} FROM cards WHERE token = ?`)
      .get(token) as unknown as CardRow | undefined;
    return row ? toRecord(row) : null;
  }

  /** Inserts the card, or updates its stamps when it exists. */
  save(card: CardRecord): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO cards (token, merchant_id, stamps, google_wallet, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET stamps = excluded.stamps, updated_at = excluded.updated_at`,
      )
      .run(
        card.token,
        card.merchantId,
        card.stamps,
        card.googleWallet ? 1 : 0,
        now,
        now,
      );
  }

  markGoogleWallet(token: string): void {
    this.db
      .prepare(
        'UPDATE cards SET google_wallet = 1, updated_at = ? WHERE token = ?',
      )
      .run(new Date().toISOString(), token);
  }

  findWithGoogleWallet(): CardRecord[] {
    const rows = this.db
      .prepare(
        `SELECT ${COLUMNS} FROM cards WHERE google_wallet = 1 ORDER BY created_at`,
      )
      .all() as unknown as CardRow[];
    return rows.map(toRecord);
  }
}

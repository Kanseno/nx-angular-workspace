import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type {
  CardTemplate,
  MerchantColors,
  MerchantRecord,
} from './merchant.model';
import { MERCHANTS_DB } from './merchants.tokens';

interface MerchantRow {
  id: string;
  name: string;
  template: string;
  active: number;
  logo_file: string | null;
  reward_name: string;
  stamps_required: number;
  colors: string;
  created_at: string;
  updated_at: string;
}

const COLUMNS =
  'id, name, template, active, logo_file, reward_name, stamps_required, colors, created_at, updated_at';

function toRecord(row: MerchantRow): MerchantRecord {
  return {
    id: row.id,
    name: row.name,
    template: row.template as CardTemplate,
    active: row.active === 1,
    logoFile: row.logo_file,
    rewardName: row.reward_name,
    stampsRequired: row.stamps_required,
    colors: JSON.parse(row.colors) as MerchantColors,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toParams(record: MerchantRecord): SQLInputValue[] {
  return [
    record.id,
    record.name,
    record.template,
    record.active ? 1 : 0,
    record.logoFile,
    record.rewardName,
    record.stampsRequired,
    JSON.stringify(record.colors),
    record.createdAt,
    record.updatedAt,
  ];
}

/** SQL access to the `merchants` table. Knows nothing about defaults or files. */
@Injectable()
export class MerchantsRepository {
  constructor(@Inject(MERCHANTS_DB) private readonly db: DatabaseSync) {
    db.exec(`CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      template TEXT NOT NULL CHECK (template IN ('premium', 'artisanale')),
      active INTEGER NOT NULL DEFAULT 0,
      logo_file TEXT,
      reward_name TEXT NOT NULL,
      stamps_required INTEGER NOT NULL,
      colors TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`);
  }

  count(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS n FROM merchants').get() as
      | { n: number }
      | undefined;
    return row?.n ?? 0;
  }

  findAll(): MerchantRecord[] {
    const rows = this.db
      .prepare(`SELECT ${COLUMNS} FROM merchants`)
      .all() as unknown as MerchantRow[];
    return rows.map(toRecord);
  }

  findById(id: string): MerchantRecord | null {
    const row = this.db
      .prepare(`SELECT ${COLUMNS} FROM merchants WHERE id = ?`)
      .get(id) as unknown as MerchantRow | undefined;
    return row ? toRecord(row) : null;
  }

  exists(id: string): boolean {
    return (
      this.db.prepare('SELECT 1 FROM merchants WHERE id = ?').get(id) !==
      undefined
    );
  }

  insert(record: MerchantRecord): void {
    this.db
      .prepare(
        `INSERT INTO merchants (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(...toParams(record));
  }

  /** Replaces every column but `id` and `created_at`. */
  update(record: MerchantRecord): void {
    this.db
      .prepare(
        `UPDATE merchants SET name = ?, template = ?, active = ?, logo_file = ?,
           reward_name = ?, stamps_required = ?, colors = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        record.name,
        record.template,
        record.active ? 1 : 0,
        record.logoFile,
        record.rewardName,
        record.stampsRequired,
        JSON.stringify(record.colors),
        record.updatedAt,
        record.id,
      );
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM merchants WHERE id = ?').run(id);
  }
}

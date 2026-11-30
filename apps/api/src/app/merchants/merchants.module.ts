import { Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR, DataDir, resolveDataDir } from '../storage/data-dir';
import { AdminMerchantsController } from './admin-merchants.controller';
import { MerchantLogosController } from './merchant-logos.controller';
import { MerchantsRepository } from './merchants.repository';
import { MerchantsService } from './merchants.service';
import {
  MERCHANT_LOGOS_DIR,
  MERCHANTS_DB,
  SEED_LOGOS_DIR,
} from './merchants.tokens';
import { PublicMerchantsController } from './public-merchants.controller';

/** `assets/` sits next to the bundle in `dist`, and at `src/assets` when run from sources (tests). */
function findSeedLogosDir(): string | null {
  return (
    [
      join(__dirname, 'assets', 'seed-logos'),
      join(__dirname, '..', '..', 'assets', 'seed-logos'),
    ].find((dir) => existsSync(dir)) ?? null
  );
}

@Module({
  controllers: [
    AdminMerchantsController,
    PublicMerchantsController,
    MerchantLogosController,
  ],
  providers: [
    { provide: DATA_DIR, useFactory: () => resolveDataDir() },
    {
      provide: MERCHANTS_DB,
      inject: [DATA_DIR],
      useFactory: ({ databasePath }: DataDir) => new DatabaseSync(databasePath),
    },
    {
      provide: MERCHANT_LOGOS_DIR,
      inject: [DATA_DIR],
      useFactory: ({ logosDir }: DataDir) => logosDir,
    },
    { provide: SEED_LOGOS_DIR, useFactory: findSeedLogosDir },
    MerchantsRepository,
    MerchantsService,
  ],
  exports: [MerchantsService, MERCHANTS_DB],
})
export class MerchantsModule implements OnModuleDestroy {
  constructor(@Inject(MERCHANTS_DB) private readonly db: DatabaseSync) {}

  onModuleDestroy(): void {
    if (this.db.isOpen) {
      this.db.close();
    }
  }
}

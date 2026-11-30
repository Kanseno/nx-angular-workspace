import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { MerchantsModule } from './merchants/merchants.module';
import { StampsModule } from './stamps/stamps.module';
import { WalletModule } from './wallet/wallet.module';

@Module({
  imports: [HealthModule, MerchantsModule, StampsModule, WalletModule],
})
export class AppModule {}

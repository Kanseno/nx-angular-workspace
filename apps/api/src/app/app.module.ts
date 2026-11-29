import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { MerchantsModule } from './merchants/merchants.module';

@Module({
  imports: [HealthModule, MerchantsModule],
})
export class AppModule {}

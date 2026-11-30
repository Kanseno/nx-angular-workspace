import { Module } from '@nestjs/common';
import { MerchantsModule } from '../merchants/merchants.module';
import { StampImagesController } from './stamp-images.controller';

/** Google Wallet passes for the customer cards. */
@Module({
  imports: [MerchantsModule],
  controllers: [StampImagesController],
})
export class WalletModule {}

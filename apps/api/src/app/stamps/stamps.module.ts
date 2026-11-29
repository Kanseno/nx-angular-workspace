import { Module } from '@nestjs/common';
import { MerchantsModule } from '../merchants/merchants.module';
import { CardsController } from './cards.controller';
import { StampCodesController } from './stamp-codes.controller';
import { StampsService } from './stamps.service';

@Module({
  imports: [MerchantsModule],
  controllers: [StampCodesController, CardsController],
  providers: [StampsService],
})
export class StampsModule {}

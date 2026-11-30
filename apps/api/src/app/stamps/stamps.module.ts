import { Module } from '@nestjs/common';
import { MerchantsModule } from '../merchants/merchants.module';
import { CardsController } from './cards.controller';
import { CardsRepository } from './cards.repository';
import { StampCodesController } from './stamp-codes.controller';
import { StampsService } from './stamps.service';

@Module({
  imports: [MerchantsModule],
  controllers: [StampCodesController, CardsController],
  providers: [CardsRepository, StampsService],
  exports: [StampsService, CardsRepository],
})
export class StampsModule {}

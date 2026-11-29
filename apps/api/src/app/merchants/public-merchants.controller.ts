import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MerchantDto } from './dto/merchant.dto';
import { toMerchantDto } from './merchant.mapper';
import { MerchantsService } from './merchants.service';

/** Read-only access for the loyalty card: active merchants only. */
@ApiTags('merchants')
@Controller('merchants')
export class PublicMerchantsController {
  constructor(private readonly merchants: MerchantsService) {}

  @Get()
  @ApiOperation({
    operationId: 'listActiveMerchants',
    summary: 'Active merchants, sorted by name (card demo)',
  })
  @ApiOkResponse({ type: MerchantDto, isArray: true })
  listActive(): MerchantDto[] {
    return this.merchants.listActive().map(toMerchantDto);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getActiveMerchant',
    summary: 'An active merchant; 404 when missing or inactive',
  })
  @ApiOkResponse({ type: MerchantDto })
  @ApiNotFoundResponse()
  getActive(@Param('id') id: string): MerchantDto {
    return toMerchantDto(this.merchants.getActive(id));
  }
}

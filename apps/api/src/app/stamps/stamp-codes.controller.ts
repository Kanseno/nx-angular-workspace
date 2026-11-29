import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiGoneResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateStampCodeDto,
  RedeemResultDto,
  RedeemStampCodeDto,
  StampCodeDto,
} from './stamps.dto';
import { StampsService } from './stamps.service';

/** One-time codes shown as a QR by the merchant app, redeemed by the customer. */
@ApiTags('stamp-codes')
@Controller('stamp-codes')
export class StampCodesController {
  constructor(private readonly stamps: StampsService) {}

  @Post()
  @ApiOperation({
    operationId: 'createStampCode',
    summary: 'Issue a one-time code for the demo merchant (valid 5 minutes)',
  })
  @ApiCreatedResponse({ type: StampCodeDto })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse({ description: 'Demo merchant missing or inactive' })
  create(@Body() body: CreateStampCodeDto): StampCodeDto {
    return this.stamps.createCode(body.stamps);
  }

  @Get(':code')
  @ApiOperation({
    operationId: 'getStampCode',
    summary: 'Status and merchant of a code',
  })
  @ApiOkResponse({ type: StampCodeDto })
  @ApiNotFoundResponse()
  get(@Param('code', new ParseUUIDPipe()) code: string): StampCodeDto {
    return this.stamps.getCode(code);
  }

  @Post(':code/redeem')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'redeemStampCode',
    summary: 'Consume a code and add its stamps to the customer card',
  })
  @ApiOkResponse({ type: RedeemResultDto })
  @ApiNotFoundResponse({ description: 'Unknown code or merchant unavailable' })
  @ApiConflictResponse({ description: 'Code already used' })
  @ApiGoneResponse({ description: 'Code expired' })
  redeem(
    @Param('code', new ParseUUIDPipe()) code: string,
    @Body() body: RedeemStampCodeDto,
  ): RedeemResultDto {
    return this.stamps.redeem(code, body.cardToken);
  }
}

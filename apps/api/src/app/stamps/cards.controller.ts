import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CardDto } from './stamps.dto';
import { StampsService } from './stamps.service';

/** Customer cards credited by stamp codes. */
@ApiTags('cards')
@Controller('cards')
export class CardsController {
  constructor(private readonly stamps: StampsService) {}

  @Get(':token')
  @ApiOperation({ operationId: 'getCard', summary: 'A customer card' })
  @ApiOkResponse({ type: CardDto })
  @ApiNotFoundResponse()
  get(@Param('token', new ParseUUIDPipe()) token: string): CardDto {
    return this.stamps.getCard(token);
  }
}

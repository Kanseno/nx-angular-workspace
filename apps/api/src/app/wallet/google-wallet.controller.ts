import { Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GoogleWalletSaveLinkDto } from './google-wallet.dto';
import { GoogleWalletService } from './google-wallet.service';

/** "Add to Google Wallet" for a customer card. */
@ApiTags('cards')
@Controller('cards')
export class GoogleWalletController {
  constructor(private readonly wallet: GoogleWalletService) {}

  @Post(':token/google-wallet')
  @ApiOperation({
    operationId: 'createGoogleWalletSaveLink',
    summary: 'Creates the Google Wallet card and returns its save link',
  })
  @ApiCreatedResponse({ type: GoogleWalletSaveLinkDto })
  @ApiNotFoundResponse({ description: 'Unknown card' })
  @ApiServiceUnavailableResponse({
    description: 'Google Wallet not configured',
  })
  @ApiBadGatewayResponse({ description: 'Google Wallet API error' })
  async createSaveLink(
    @Param('token', new ParseUUIDPipe()) token: string,
  ): Promise<GoogleWalletSaveLinkDto> {
    return { saveUrl: await this.wallet.createSaveLink(token) };
  }
}

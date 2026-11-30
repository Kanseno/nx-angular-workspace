import { ApiProperty } from '@nestjs/swagger';

export class GoogleWalletSaveLinkDto {
  @ApiProperty({
    format: 'uri',
    example: 'https://pay.google.com/gp/v/save/eyJhbGciOiJSUzI1NiJ9...',
    description: 'Opens Google Wallet to save the card',
  })
  readonly saveUrl!: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { MAX_STAMPS_PER_CODE, MIN_STAMPS_PER_CODE } from './demo-merchant';

export const STAMP_CODE_STATUSES = ['pending', 'redeemed', 'expired'] as const;

export type StampCodeStatus = (typeof STAMP_CODE_STATUSES)[number];

export class CreateStampCodeDto {
  @ApiProperty({
    minimum: MIN_STAMPS_PER_CODE,
    maximum: MAX_STAMPS_PER_CODE,
    example: 2,
    description: 'Stamps granted by the code',
  })
  @IsInt()
  @Min(MIN_STAMPS_PER_CODE)
  @Max(MAX_STAMPS_PER_CODE)
  readonly stamps!: number;
}

export class StampCodeDto {
  @ApiProperty({ format: 'uuid', description: 'One-time code' })
  readonly code!: string;

  @ApiProperty({ example: 'fournil' })
  readonly merchantId!: string;

  @ApiProperty({ example: 2 })
  readonly stamps!: number;

  @ApiProperty({ format: 'date-time' })
  readonly expiresAt!: string;

  @ApiProperty({ enum: STAMP_CODE_STATUSES, enumName: 'StampCodeStatus' })
  readonly status!: StampCodeStatus;
}

export class RedeemStampCodeDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Card kept by the customer; a new card is created when missing or unknown',
  })
  @IsOptional()
  @IsUUID()
  readonly cardToken?: string;
}

export class CardDto {
  @ApiProperty({ format: 'uuid' })
  readonly token!: string;

  @ApiProperty({ example: 'fournil' })
  readonly merchantId!: string;

  @ApiProperty({ example: 2 })
  readonly stamps!: number;
}

export class RedeemResultDto {
  @ApiProperty({ type: CardDto })
  readonly card!: CardDto;

  @ApiProperty({
    example: 2,
    description: 'Stamps actually added (0 when the card was already full)',
  })
  readonly added!: number;
}

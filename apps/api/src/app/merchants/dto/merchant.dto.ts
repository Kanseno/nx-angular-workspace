import { ApiProperty } from '@nestjs/swagger';
import { CARD_TEMPLATES, type CardTemplate } from '../merchant.model';

export class MerchantColorsDto {
  @ApiProperty({ example: '#f6ede1', description: 'Page background' })
  readonly background!: string;

  @ApiProperty({ example: '#fffaf3', description: 'Card background' })
  readonly surface!: string;

  @ApiProperty({
    example: '#3b2414',
    description: 'Text on surface/background',
  })
  readonly onSurface!: string;

  @ApiProperty({ example: '#9a3f12', description: 'Brand color' })
  readonly primary!: string;

  @ApiProperty({ example: '#ffffff', description: 'Text on primary' })
  readonly onPrimary!: string;

  @ApiProperty({ example: '#8a7563', description: 'Outline of an empty stamp' })
  readonly stampEmpty!: string;
}

export class MerchantDto {
  @ApiProperty({ example: 'fournil', description: 'Slug, immutable' })
  readonly id!: string;

  @ApiProperty({ example: 'Le Fournil d’Élise', minLength: 1, maxLength: 80 })
  readonly name!: string;

  @ApiProperty({ enum: CARD_TEMPLATES, enumName: 'CardTemplate' })
  readonly template!: CardTemplate;

  @ApiProperty()
  readonly active!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '/api/merchant-logos/fournil-3f2a9c.png',
    description: 'Path relative to the API origin, or null without a logo',
  })
  readonly logoUrl!: string | null;

  @ApiProperty({ example: 'Une récompense offerte' })
  readonly rewardName!: string;

  @ApiProperty({ example: 10 })
  readonly stampsRequired!: number;

  @ApiProperty({ type: MerchantColorsDto })
  readonly colors!: MerchantColorsDto;

  @ApiProperty({ format: 'date-time' })
  readonly createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  readonly updatedAt!: string;
}

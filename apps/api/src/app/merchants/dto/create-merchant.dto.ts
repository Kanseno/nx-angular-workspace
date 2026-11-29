import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';
import {
  CARD_TEMPLATES,
  MAX_NAME_LENGTH,
  type CardTemplate,
} from '../merchant.model';

export const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMerchantDto {
  @ApiProperty({ minLength: 1, maxLength: MAX_NAME_LENGTH })
  @Transform(trim)
  @IsString()
  @Length(1, MAX_NAME_LENGTH)
  readonly name!: string;

  @ApiProperty({ enum: CARD_TEMPLATES, enumName: 'CardTemplate' })
  @IsIn(CARD_TEMPLATES)
  readonly template!: CardTemplate;
}

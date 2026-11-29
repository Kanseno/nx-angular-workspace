import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, Length } from 'class-validator';
import {
  CARD_TEMPLATES,
  MAX_NAME_LENGTH,
  type CardTemplate,
} from '../merchant.model';
import { trim } from './create-merchant.dto';

export class UpdateMerchantDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: MAX_NAME_LENGTH })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, MAX_NAME_LENGTH)
  readonly name?: string;

  @ApiPropertyOptional({ enum: CARD_TEMPLATES, enumName: 'CardTemplate' })
  @IsOptional()
  @IsIn(CARD_TEMPLATES)
  readonly template?: CardTemplate;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  readonly active?: boolean;
}

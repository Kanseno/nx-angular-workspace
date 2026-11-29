import type { MerchantDto } from '@nx-angular-workspace/api-client-ts';
import {
  DEFAULT_MERCHANT_LOGO,
  MerchantTheme,
} from '@nx-angular-workspace/loyalty-card-util-theme';

/** Size the card displays the logo at (uploaded images are scaled with `object-fit: contain`). */
const LOGO_SIZE = 64;

export function toMerchantTheme(dto: MerchantDto): MerchantTheme {
  return {
    id: dto.id,
    name: dto.name,
    logo: dto.logoUrl
      ? {
          src: dto.logoUrl,
          raster: dto.logoUrl,
          width: LOGO_SIZE,
          height: LOGO_SIZE,
        }
      : DEFAULT_MERCHANT_LOGO,
    rewardName: dto.rewardName,
    stampsRequired: dto.stampsRequired,
    colors: { ...dto.colors },
    cardStyle: dto.template,
  };
}

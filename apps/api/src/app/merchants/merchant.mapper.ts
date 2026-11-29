import { GLOBAL_PREFIX } from '../global-prefix';
import type { MerchantDto } from './dto/merchant.dto';
import type { MerchantRecord } from './merchant.model';

/** Public path of the logo files (served by `MerchantLogosController`). */
export const MERCHANT_LOGOS_PATH = 'merchant-logos';

export function toMerchantDto(record: MerchantRecord): MerchantDto {
  return {
    id: record.id,
    name: record.name,
    template: record.template,
    active: record.active,
    logoUrl: record.logoFile
      ? `/${GLOBAL_PREFIX}/${MERCHANT_LOGOS_PATH}/${record.logoFile}`
      : null,
    rewardName: record.rewardName,
    stampsRequired: record.stampsRequired,
    colors: { ...record.colors },
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

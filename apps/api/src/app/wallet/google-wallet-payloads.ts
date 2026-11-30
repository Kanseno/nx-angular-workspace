import { GLOBAL_PREFIX } from '../global-prefix';
import { toMerchantDto } from '../merchants/merchant.mapper';
import type { MerchantRecord } from '../merchants/merchant.model';
import type { CardRecord } from '../stamps/cards.repository';
import { STAMP_IMAGES_PATH } from './stamp-images.controller';
import { stampImageVersion } from './stamp-image';
import type { WalletConfig } from './wallet-config';

/** A Google Wallet resource body (class or object), with its id. */
export type WalletResource = Record<string, unknown> & { id: string };

const LANGUAGE = 'fr';

function localized(value: string): Record<string, unknown> {
  return { defaultValue: { language: LANGUAGE, value } };
}

/** Google id of the merchant's loyalty class (single merchant: Le Fournil). */
export function classId(config: WalletConfig, merchantId: string): string {
  return `${config.issuerId}.${merchantId}`;
}

/** Google id of a customer card. */
export function objectId(config: WalletConfig, token: string): string {
  return `${config.issuerId}.${token}`;
}

export function stampImageUrl(
  config: WalletConfig,
  merchant: MerchantRecord,
  stamps: number,
): string {
  return `${config.publicApiUrl}/${GLOBAL_PREFIX}/${STAMP_IMAGES_PATH}/${merchant.id}/${stamps}.png?v=${stampImageVersion(merchant)}`;
}

/** The `LoyaltyClass` of the merchant. */
export function buildLoyaltyClass(
  config: WalletConfig,
  merchant: MerchantRecord,
): WalletResource {
  const logoUrl = toMerchantDto(merchant).logoUrl;
  return {
    id: classId(config, merchant.id),
    issuerName: merchant.name,
    programName: 'Carte fidélité',
    ...(logoUrl && {
      programLogo: {
        sourceUri: { uri: `${config.publicApiUrl}${logoUrl}` },
        contentDescription: localized(`Logo ${merchant.name}`),
      },
    }),
    hexBackgroundColor: merchant.colors.background,
    reviewStatus: 'UNDER_REVIEW',
  };
}

/** The `LoyaltyObject` of a customer card: stamps as text, never money. */
export function buildLoyaltyObject(
  config: WalletConfig,
  merchant: MerchantRecord,
  card: CardRecord,
): WalletResource {
  const required = merchant.stampsRequired;
  return {
    id: objectId(config, card.token),
    classId: classId(config, merchant.id),
    state: 'ACTIVE',
    loyaltyPoints: {
      label: 'Coches',
      balance: { string: `${card.stamps} / ${required}` },
    },
    heroImage: {
      sourceUri: { uri: stampImageUrl(config, merchant, card.stamps) },
      contentDescription: localized(`${card.stamps} coches sur ${required}`),
    },
    textModulesData: [
      {
        id: 'reward',
        header: 'Récompense',
        body: `${required} coches = ${merchant.rewardName}`,
      },
    ],
    linksModuleData: {
      uris: [
        {
          id: 'card',
          uri: `${config.webUrl}/card/${card.token}`,
          description: 'Voir ma carte',
        },
      ],
    },
  };
}

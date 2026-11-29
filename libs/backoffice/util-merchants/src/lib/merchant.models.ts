/** Visual direction of the loyalty card (mirrors the API's `CardTemplate`). */
export type CardTemplate = 'premium' | 'artisanale';

export const CARD_TEMPLATE_LABELS: Readonly<Record<CardTemplate, string>> = {
  premium: 'Premium',
  artisanale: 'Artisanale',
};

/** What the back office displays of a merchant (the API's `MerchantDto` satisfies it). */
export interface MerchantSummary {
  readonly id: string;
  readonly name: string;
  readonly template: CardTemplate;
  readonly active: boolean;
  /** Path relative to the API origin, or `null` without a logo. */
  readonly logoUrl: string | null;
}

/**
 * What the merchant form submits.
 * `logo`: a new file, `'keep'` the current one, `'remove'` it, or `null` (creation without logo).
 */
export interface MerchantFormValue {
  readonly name: string;
  readonly template: CardTemplate;
  readonly active: boolean;
  readonly logo: File | null | 'keep' | 'remove';
}

export const MAX_NAME_LENGTH = 80;

/** Same limits as the API: PNG, JPEG or WebP, 1 MB. */
export const LOGO_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
];
export const MAX_LOGO_BYTES = 1_048_576;

/** Why a logo file is refused, or `null` when it is accepted. */
export function logoFileError(file: File): string | null {
  if (!LOGO_TYPES.includes(file.type)) {
    return 'Format non pris en charge : choisissez un PNG, un JPEG ou un WebP.';
  }
  if (file.size > MAX_LOGO_BYTES) {
    return 'Fichier trop lourd : 1 Mo maximum.';
  }
  return null;
}

export const CARD_TEMPLATES = ['premium', 'artisanale'] as const;

/** Visual direction of the loyalty card (see the Rive card, issue #15). */
export type CardTemplate = (typeof CARD_TEMPLATES)[number];

/** Hex colors used to skin the card. */
export interface MerchantColors {
  background: string;
  surface: string;
  onSurface: string;
  primary: string;
  onPrimary: string;
  stampEmpty: string;
}

/** A merchant (restaurant) as stored in the `merchants` table. */
export interface MerchantRecord {
  /** Slug derived from the name at creation; never changes. */
  id: string;
  name: string;
  template: CardTemplate;
  active: boolean;
  /** File name in the logos directory, or `null` without a logo. */
  logoFile: string | null;
  rewardName: string;
  stampsRequired: number;
  colors: MerchantColors;
  /** ISO 8601. */
  createdAt: string;
  /** ISO 8601. */
  updatedAt: string;
}

export interface CreateMerchantInput {
  name: string;
  template: CardTemplate;
}

export interface UpdateMerchantInput {
  name?: string;
  template?: CardTemplate;
  active?: boolean;
}

export interface UploadedLogo {
  buffer: Buffer;
  mimetype: string;
}

/** Accepted logo types (decodable by the Rive runtime) and their file extension. */
export const LOGO_EXTENSIONS: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/** 1 MiB. */
export const MAX_LOGO_BYTES = 1_048_576;

export const MAX_NAME_LENGTH = 80;

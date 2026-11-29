/** Number of stamps needed for a reward when the merchant does not override it. */
export const DEFAULT_STAMPS_REQUIRED = 10;

/** Colors a merchant can skin the card with. All values are hex colors. */
export interface MerchantColors {
  /** Page background around the card. */
  readonly background: string;
  /** Card background. */
  readonly surface: string;
  /** Text on `surface` and on `background`. */
  readonly onSurface: string;
  /** Brand color: filled stamps, reward banner. */
  readonly primary: string;
  /** Text on `primary`. */
  readonly onPrimary: string;
  /** Outline of a stamp not yet earned. */
  readonly stampEmpty: string;
}

/** Visual direction of the animated card. */
export type CardStyle = 'premium' | 'artisanale';

export interface MerchantLogo {
  /** Vector logo used by the HTML card. */
  readonly src: string;
  /**
   * Raster version of the logo (PNG, JPEG or WebP), used by the Rive card.
   * `null`: the Rive card keeps the logo it was published with.
   */
  readonly raster: string | null;
  readonly width: number;
  readonly height: number;
}

/** Neutral logo shown when a merchant has none. */
export const DEFAULT_MERCHANT_LOGO: MerchantLogo = {
  src: '/merchants/default.svg',
  raster: null,
  width: 64,
  height: 64,
};

/** Everything needed to render the shared card template for one merchant. */
export interface MerchantTheme {
  readonly id: string;
  readonly name: string;
  readonly logo: MerchantLogo;
  readonly rewardName: string;
  readonly stampsRequired: number;
  readonly colors: MerchantColors;
  /** Default direction of the animated card. */
  readonly cardStyle: CardStyle;
}

/** CSS custom properties consumed by the card styles (`var(--lc-color-*)`). */
export type MerchantThemeCssVars = Readonly<Record<`--lc-${string}`, string>>;

export function merchantThemeCssVars(
  theme: MerchantTheme,
): MerchantThemeCssVars {
  const { colors } = theme;
  return {
    '--lc-color-background': colors.background,
    '--lc-color-surface': colors.surface,
    '--lc-color-on-surface': colors.onSurface,
    '--lc-color-primary': colors.primary,
    '--lc-color-on-primary': colors.onPrimary,
    '--lc-color-stamp-empty': colors.stampEmpty,
  };
}

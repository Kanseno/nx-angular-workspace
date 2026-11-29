import {
  CardStyle,
  MerchantColors,
  MerchantTheme,
} from '@nx-angular-workspace/loyalty-card-util-theme';

/** One-shot animations of the Rive card (view model triggers). */
export type CardAnimation = 'create' | 'stampAdded' | 'complete';

/** Asks the card to play `kind`; a new `id` replays it. */
export interface CardAnimationRequest {
  readonly kind: CardAnimation;
  readonly id: number;
}

/** Colors pushed to the Rive `Merchant` view model, same roles as `MerchantColors`. */
export type RiveCardColorName = Exclude<keyof MerchantColors, 'background'>;

/** Values of the Rive `Merchant` view model, colors as opaque ARGB integers. */
export interface RiveCardData {
  name: string;
  reward: string;
  stamps: number;
  stampsRequired: number;
  style: CardStyle;
  colors: Record<RiveCardColorName, number>;
  /** `null`: keep the logo the Rive file was published with. */
  logoUrl: string | null;
}

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `'#C8161D'` → `0xFFC8161D` (opaque ARGB, as an unsigned integer). */
export function hexToArgb(hex: string): number {
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Expected a hex color (#rgb or #rrggbb), got "${hex}"`);
  }
  const digits =
    hex.length === 4
      ? [...hex.slice(1)].map((d) => d + d).join('')
      : hex.slice(1);
  return 0xff000000 + parseInt(digits, 16);
}

export function toRiveCardData(
  theme: MerchantTheme,
  stamps: number,
  style: CardStyle,
): RiveCardData {
  const { colors } = theme;
  return {
    name: theme.name,
    reward: theme.rewardName,
    stamps: Math.min(Math.max(Math.trunc(stamps), 0), theme.stampsRequired),
    stampsRequired: theme.stampsRequired,
    style,
    colors: {
      surface: hexToArgb(colors.surface),
      onSurface: hexToArgb(colors.onSurface),
      primary: hexToArgb(colors.primary),
      onPrimary: hexToArgb(colors.onPrimary),
      stampEmpty: hexToArgb(colors.stampEmpty),
    },
    logoUrl: theme.logo.raster,
  };
}

const clampPercent = (value: number): number =>
  Math.min(Math.max(value, 0), 100);

/** Pointer position over `rect`, in percent of its size (0–100 on both axes, 50 = centre). */
export function pointerToPercent(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 50, y: 50 };
  }
  return {
    x: clampPercent(((clientX - rect.left) / rect.width) * 100),
    y: clampPercent(((clientY - rect.top) / rect.height) * 100),
  };
}

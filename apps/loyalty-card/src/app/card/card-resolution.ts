import type { MerchantTheme } from '@nx-angular-workspace/loyalty-card-util-theme';
import type { CustomerCard } from './mock-cards';

/** What `/card/:token` shows. */
export type CardResolution =
  | {
      readonly status: 'found';
      readonly card: CustomerCard;
      /** Active merchants the demo bar cycles through (`?demo` only, empty otherwise). */
      readonly demoThemes: readonly MerchantTheme[];
    }
  | { readonly status: 'not-found' }
  | { readonly status: 'unavailable' };

/** Tokens of the cards stored by the API (credited by stamp QR codes), unlike `demo-*`. */
export const API_CARD_TOKEN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

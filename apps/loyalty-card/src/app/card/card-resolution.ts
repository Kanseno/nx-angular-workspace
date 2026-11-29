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

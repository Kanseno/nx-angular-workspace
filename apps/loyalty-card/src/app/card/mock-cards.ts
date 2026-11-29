import type { MerchantTheme } from '@nx-angular-workspace/loyalty-card-util-theme';

/** A customer's card as the page needs it. */
export interface CustomerCard {
  readonly token: string;
  readonly stamps: number;
  readonly theme: MerchantTheme;
}

/** What a token points to; the merchant itself comes from the API. */
export interface MockCardRef {
  readonly merchantId: string;
  readonly stamps: number;
}

/** Mock cards, keyed by the opaque token printed in the QR code (until cards are stored by the API). */
const MOCK_CARDS: Readonly<Record<string, MockCardRef>> = {
  'demo-fournil': { merchantId: 'fournil', stamps: 3 },
  'demo-fournil-complete': { merchantId: 'fournil', stamps: 10 },
  'demo-lumiere': { merchantId: 'lumiere', stamps: 5 },
  'demo-pizzapero': { merchantId: 'pizzapero', stamps: 6 },
  'demo-pizzapero-complete': { merchantId: 'pizzapero', stamps: 10 },
};

/** Generic demo card of any merchant: `demo-<merchantId>`. */
const DEMO_TOKEN = /^demo-(.+)$/;
const DEMO_STAMPS = 3;

/** Explicit mock cards first, then `demo-<merchantId>` with 3 stamps; `null` for anything else. */
export function findMockCardRef(token: string): MockCardRef | null {
  if (Object.hasOwn(MOCK_CARDS, token)) {
    return MOCK_CARDS[token];
  }
  const demo = DEMO_TOKEN.exec(token);
  return demo ? { merchantId: demo[1], stamps: DEMO_STAMPS } : null;
}

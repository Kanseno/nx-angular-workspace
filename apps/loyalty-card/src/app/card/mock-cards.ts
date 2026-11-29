import {
  MOCK_MERCHANT_THEMES,
  MerchantTheme,
  MockMerchantId,
} from '@nx-angular-workspace/loyalty-card-util-theme';

/** A customer's card as the page needs it. Will come from the API (issue #6). */
export interface CustomerCard {
  readonly token: string;
  readonly stamps: number;
  readonly theme: MerchantTheme;
}

/** Mock cards, keyed by the opaque token printed in the QR code. */
const MOCK_CARDS: Readonly<
  Record<string, { merchant: MockMerchantId; stamps: number }>
> = {
  'demo-fournil': { merchant: 'fournil', stamps: 3 },
  'demo-fournil-complete': { merchant: 'fournil', stamps: 10 },
  'demo-lumiere': { merchant: 'lumiere', stamps: 5 },
  'demo-pizzapero': { merchant: 'pizzapero', stamps: 6 },
  'demo-pizzapero-complete': { merchant: 'pizzapero', stamps: 10 },
};

export function findMockCard(token: string): CustomerCard | null {
  if (!Object.hasOwn(MOCK_CARDS, token)) {
    return null;
  }
  const { merchant, stamps } = MOCK_CARDS[token];
  return { token, stamps, theme: MOCK_MERCHANT_THEMES[merchant] };
}

/** Key of the customer's card token for one merchant. */
function key(merchantId: string): string {
  return `lc.card.${merchantId}`;
}

/** The card token kept for this merchant, or `null` (none, or storage unavailable). */
export function readCardToken(merchantId: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key(merchantId)) ?? null;
  } catch {
    return null;
  }
}

/** Keeps the card token for this merchant; silently does nothing when storage is unavailable. */
export function saveCardToken(merchantId: string, token: string): void {
  try {
    globalThis.localStorage?.setItem(key(merchantId), token);
  } catch {
    // Private browsing or blocked storage: the next scan creates a new card.
  }
}

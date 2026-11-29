import { inject, RESPONSE_INIT } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { CustomerCard, findMockCard } from './mock-cards';

/**
 * Looks up the card for `:token`. On the server, an unknown token answers 404
 * so the page is not cached or indexed as a valid card.
 */
export const cardResolver: ResolveFn<CustomerCard | null> = (route) => {
  const card = findMockCard(route.paramMap.get('token') ?? '');
  if (!card) {
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }
  return card;
};

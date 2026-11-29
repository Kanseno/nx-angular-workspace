import { HttpErrorResponse } from '@angular/common/http';
import { inject, RESPONSE_INIT } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { Api, getCard } from '@nx-angular-workspace/api-client-ts';
import { MerchantApi } from '@nx-angular-workspace/loyalty-card-data-access-merchant';
import { CardResolution } from './card-resolution';
import { findMockCardRef, MockCardRef } from './mock-cards';

const HTTP_STATUS: Readonly<Record<'not-found' | 'unavailable', number>> = {
  'not-found': 404,
  unavailable: 503,
};

/** Tokens of the cards stored by the API (credited by stamp QR codes). */
const API_CARD_TOKEN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type CardRefLookup =
  | { readonly status: 'found'; readonly ref: MockCardRef }
  | { readonly status: 'not-found' }
  | { readonly status: 'unavailable' };

/** Mock `demo-*` cards first, then the cards stored by the API. */
async function findCardRef(api: Api, token: string): Promise<CardRefLookup> {
  const mock = findMockCardRef(token);
  if (mock) {
    return { status: 'found', ref: mock };
  }
  if (!API_CARD_TOKEN.test(token)) {
    return { status: 'not-found' };
  }
  try {
    const { merchantId, stamps } = await api.invoke(getCard, { token });
    return { status: 'found', ref: { merchantId, stamps } };
  } catch (error: unknown) {
    return error instanceof HttpErrorResponse && error.status === 404
      ? { status: 'not-found' }
      : { status: 'unavailable' };
  }
}

/**
 * Looks up the card for `:token`, then its merchant through the API.
 * On the server, an unknown token or an inactive merchant answers 404 (not cached or indexed
 * as a valid card) and an unreachable API answers 503.
 */
export const cardResolver: ResolveFn<CardResolution> = async (route) => {
  const api = inject(Api);
  const merchantApi = inject(MerchantApi);
  const responseInit = inject(RESPONSE_INIT, { optional: true });
  const fail = (status: 'not-found' | 'unavailable'): CardResolution => {
    if (responseInit) {
      responseInit.status = HTTP_STATUS[status];
    }
    return { status };
  };

  const token = route.paramMap.get('token') ?? '';
  const card = await findCardRef(api, token);
  if (card.status !== 'found') {
    return fail(card.status);
  }
  const { ref } = card;
  const [lookup, demoThemes] = await Promise.all([
    merchantApi.findActive(ref.merchantId),
    route.queryParamMap.has('demo') ? merchantApi.listActive() : [],
  ]);
  if (lookup.status !== 'found') {
    return fail(lookup.status);
  }
  return {
    status: 'found',
    card: { token, stamps: ref.stamps, theme: lookup.theme },
    demoThemes,
  };
};

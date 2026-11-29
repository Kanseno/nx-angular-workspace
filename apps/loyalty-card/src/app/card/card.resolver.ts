import { inject, RESPONSE_INIT } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { MerchantApi } from '@nx-angular-workspace/loyalty-card-data-access-merchant';
import { CardResolution } from './card-resolution';
import { findMockCardRef } from './mock-cards';

const HTTP_STATUS: Readonly<Record<'not-found' | 'unavailable', number>> = {
  'not-found': 404,
  unavailable: 503,
};

/**
 * Looks up the card for `:token`, then its merchant through the API.
 * On the server, an unknown token or an inactive merchant answers 404 (not cached or indexed
 * as a valid card) and an unreachable API answers 503.
 */
export const cardResolver: ResolveFn<CardResolution> = async (route) => {
  const merchantApi = inject(MerchantApi);
  const responseInit = inject(RESPONSE_INIT, { optional: true });
  const fail = (status: 'not-found' | 'unavailable'): CardResolution => {
    if (responseInit) {
      responseInit.status = HTTP_STATUS[status];
    }
    return { status };
  };

  const token = route.paramMap.get('token') ?? '';
  const ref = findMockCardRef(token);
  if (!ref) {
    return fail('not-found');
  }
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

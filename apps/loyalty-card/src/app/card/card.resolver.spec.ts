import { HttpErrorResponse } from '@angular/common/http';
import { RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  Params,
} from '@angular/router';
import { Api, CardDto } from '@nx-angular-workspace/api-client-ts';
import {
  MerchantApi,
  MerchantLookup,
} from '@nx-angular-workspace/loyalty-card-data-access-merchant';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { CardResolution } from './card-resolution';
import { cardResolver } from './card.resolver';

const API_TOKEN = '3f2a9c1e-5b7d-4e8f-9a0b-1c2d3e4f5a6b';

describe('cardResolver', () => {
  let findActive: ReturnType<
    typeof vi.fn<(id: string) => Promise<MerchantLookup>>
  >;
  let listActive: ReturnType<typeof vi.fn>;
  let invoke: ReturnType<
    typeof vi.fn<(...args: unknown[]) => Promise<CardDto>>
  >;

  beforeEach(() => {
    findActive = vi.fn(async (id: string): Promise<MerchantLookup> => ({
      status: 'found',
      theme: { ...MOCK_MERCHANT_THEMES.fournil, id },
    }));
    listActive = vi.fn(async () => Object.values(MOCK_MERCHANT_THEMES));
    invoke = vi.fn(async () => ({
      token: API_TOKEN,
      merchantId: 'fournil',
      stamps: 4,
    }));
  });

  async function resolve(
    token: string,
    responseInit: ResponseInit | null = null,
    queryParams: Params = {},
  ): Promise<CardResolution> {
    TestBed.configureTestingModule({
      providers: [
        { provide: RESPONSE_INIT, useValue: responseInit },
        { provide: MerchantApi, useValue: { findActive, listActive } },
        { provide: Api, useValue: { invoke } },
      ],
    });
    const route = {
      paramMap: convertToParamMap({ token }),
      queryParamMap: convertToParamMap(queryParams),
    } as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() =>
      cardResolver(route, { url: `/card/${token}`, root: route }),
    ) as Promise<CardResolution>;
  }

  it('resolves an explicit mock card through the API', async () => {
    const resolution = await resolve('demo-fournil');

    expect(findActive).toHaveBeenCalledWith('fournil');
    expect(resolution).toEqual({
      status: 'found',
      card: {
        token: 'demo-fournil',
        stamps: 3,
        theme: { ...MOCK_MERCHANT_THEMES.fournil, id: 'fournil' },
      },
      demoThemes: [],
    });
    expect(listActive).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('resolves a card stored by the API, themed by its merchant', async () => {
    const resolution = await resolve(API_TOKEN);

    expect(invoke).toHaveBeenCalledWith(expect.anything(), {
      token: API_TOKEN,
    });
    expect(findActive).toHaveBeenCalledWith('fournil');
    expect(resolution).toEqual({
      status: 'found',
      card: {
        token: API_TOKEN,
        stamps: 4,
        theme: { ...MOCK_MERCHANT_THEMES.fournil, id: 'fournil' },
      },
      demoThemes: [],
    });
  });

  it('answers not-found and 404 for a card unknown to the API', async () => {
    invoke.mockRejectedValue(
      new HttpErrorResponse({ status: 404, statusText: 'Not Found' }),
    );
    const responseInit: ResponseInit = {};

    expect(await resolve(API_TOKEN, responseInit)).toEqual({
      status: 'not-found',
    });
    expect(responseInit.status).toBe(404);
    expect(findActive).not.toHaveBeenCalled();
  });

  it('answers unavailable and 503 when the cards API cannot be reached', async () => {
    invoke.mockRejectedValue(new HttpErrorResponse({ status: 0 }));
    const responseInit: ResponseInit = {};

    expect(await resolve(API_TOKEN, responseInit)).toEqual({
      status: 'unavailable',
    });
    expect(responseInit.status).toBe(503);
  });

  it('keeps the stamps of explicit mock cards', async () => {
    const resolution = await resolve('demo-pizzapero');

    expect(resolution.status === 'found' && resolution.card.stamps).toBe(6);
  });

  it('resolves demo-<id> of any merchant with 3 stamps', async () => {
    const resolution = await resolve('demo-chez-margot');

    expect(findActive).toHaveBeenCalledWith('chez-margot');
    expect(resolution.status === 'found' && resolution.card.stamps).toBe(3);
  });

  it('loads the active merchants for the demo bar with ?demo', async () => {
    const resolution = await resolve('demo-fournil', null, { demo: '' });

    expect(resolution.status === 'found' && resolution.demoThemes).toHaveLength(
      3,
    );
  });

  it('answers not-found and 404 for an inactive or missing merchant', async () => {
    findActive.mockResolvedValue({ status: 'not-found' });
    const responseInit: ResponseInit = {};

    expect(await resolve('demo-fournil', responseInit)).toEqual({
      status: 'not-found',
    });
    expect(responseInit.status).toBe(404);
  });

  it('answers not-found and 404 for a token without the demo prefix, without calling the API', async () => {
    const responseInit: ResponseInit = {};

    expect(await resolve('abc', responseInit)).toEqual({ status: 'not-found' });
    expect(responseInit.status).toBe(404);
    expect(findActive).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('answers unavailable and 503 when the API cannot be reached', async () => {
    findActive.mockResolvedValue({ status: 'unavailable' });
    const responseInit: ResponseInit = {};

    expect(await resolve('demo-fournil', responseInit)).toEqual({
      status: 'unavailable',
    });
    expect(responseInit.status).toBe(503);
  });

  it('does not fail in the browser where there is no response', async () => {
    expect(await resolve('nope', null)).toEqual({ status: 'not-found' });
  });
});

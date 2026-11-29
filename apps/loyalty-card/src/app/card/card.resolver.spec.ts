import { RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap } from '@angular/router';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme';
import { CustomerCard } from './mock-cards';
import { cardResolver } from './card.resolver';

describe('cardResolver', () => {
  function resolve(
    token: string,
    responseInit: ResponseInit | null = null,
  ): CustomerCard | null {
    TestBed.configureTestingModule({
      providers: [{ provide: RESPONSE_INIT, useValue: responseInit }],
    });
    const route = {
      paramMap: convertToParamMap({ token }),
    } as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() =>
      cardResolver(route, { url: `/card/${token}`, root: route }),
    ) as CustomerCard | null;
  }

  it('returns the card and its merchant theme for a known token', () => {
    expect(resolve('demo-fournil')).toEqual({
      token: 'demo-fournil',
      stamps: 3,
      theme: MOCK_MERCHANT_THEMES.fournil,
    });
  });

  it('resolves cards of another merchant', () => {
    expect(resolve('demo-lumiere')?.theme).toBe(MOCK_MERCHANT_THEMES.lumiere);
  });

  it('resolves the Pizzapéro demo card with 6 stamps', () => {
    const card = resolve('demo-pizzapero');
    expect(card?.stamps).toBe(6);
    expect(card?.theme.name).toBe('Pizzapéro');
  });

  it('returns null and sets a 404 status for an unknown token', () => {
    const responseInit: ResponseInit = {};
    expect(resolve('nope', responseInit)).toBeNull();
    expect(responseInit.status).toBe(404);
  });

  it('does not fail in the browser where there is no response', () => {
    expect(resolve('nope', null)).toBeNull();
  });
});

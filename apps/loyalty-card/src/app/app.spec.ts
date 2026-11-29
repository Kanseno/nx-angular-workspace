import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  MerchantApi,
  MerchantLookup,
} from '@nx-angular-workspace/loyalty-card-data-access-merchant';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { appRoutes } from './app.routes';

/** Answers like the API seeded with the former mock merchants. */
const fakeMerchantApi: Pick<MerchantApi, 'findActive' | 'listActive'> = {
  findActive: async (id: string): Promise<MerchantLookup> =>
    Object.hasOwn(MOCK_MERCHANT_THEMES, id)
      ? {
          status: 'found',
          theme: MOCK_MERCHANT_THEMES[id as keyof typeof MOCK_MERCHANT_THEMES],
        }
      : { status: 'not-found' },
  listActive: async () => Object.values(MOCK_MERCHANT_THEMES),
};

describe('App routes', () => {
  async function navigate(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(appRoutes, withComponentInputBinding()),
        { provide: MerchantApi, useValue: fakeMerchantApi },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return harness.routeNativeElement as HTMLElement;
  }

  it('renders the home page', async () => {
    const el = await navigate('/');
    expect(el.querySelector('h1')?.textContent).toContain(
      'Votre carte fidélité',
    );
  });

  it('renders a customer card with merchant, reward and stamp count', async () => {
    const el = await navigate('/card/demo-fournil');
    const text = el.textContent ?? '';
    expect(text).toContain('Le Fournil d’Élise');
    expect(text).toContain('Une viennoiserie offerte');
    expect(text).toContain('3/10');
  });

  it('applies the merchant colors to the page', async () => {
    const el = await navigate('/card/demo-lumiere');
    const main = el.querySelector('main') as HTMLElement;
    expect(main.style.getPropertyValue('--lc-color-background')).toBe(
      '#0d1b28',
    );
  });

  it('shows a not-found message for an unknown card token', async () => {
    const el = await navigate('/card/unknown');
    expect(el.querySelector('h1')?.textContent).toContain('Carte introuvable');
  });

  it('shows a not-found message for the demo card of an unknown merchant', async () => {
    const el = await navigate('/card/demo-inconnu');
    expect(el.querySelector('h1')?.textContent).toContain('Carte introuvable');
  });

  it('shows a not-found page for unknown URLs', async () => {
    const el = await navigate('/nope');
    expect(el.querySelector('h1')?.textContent).toContain('Page introuvable');
  });
});

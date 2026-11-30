import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { PLATFORM_ID, Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideApiClient } from '@nx-angular-workspace/api-client-ts';
import {
  RIVE_RUNTIME_LOADER,
  RiveRuntime,
} from '@nx-angular-workspace/loyalty-card-ui-card';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { CardResolution } from './card-resolution';
import { CardPage, OPEN_GOOGLE_WALLET } from './card-page';

const API_TOKEN = '11111111-1111-4111-8111-111111111111';
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const DEMO_THEMES = [
  MOCK_MERCHANT_THEMES.lumiere,
  MOCK_MERCHANT_THEMES.pizzapero,
  MOCK_MERCHANT_THEMES.fournil,
];

function found(stamps: number, token = 'demo-pizzapero'): CardResolution {
  return {
    status: 'found',
    card: {
      token,
      stamps,
      theme: MOCK_MERCHANT_THEMES.pizzapero,
    },
    demoThemes: DEMO_THEMES,
  };
}

describe('CardPage', () => {
  let fixture: ComponentFixture<CardPage>;
  let el: HTMLElement;

  const openGoogleWallet = vi.fn<(url: string) => void>();

  afterEach(() => {
    openGoogleWallet.mockReset();
    vi.restoreAllMocks();
  });

  async function render(
    resolution: CardResolution,
    demo?: string,
    extraProviders: Provider[] = [],
  ): Promise<void> {
    TestBed.configureTestingModule({
      imports: [CardPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiClient({ rootUrl: 'http://api.test' }),
        { provide: OPEN_GOOGLE_WALLET, useValue: openGoogleWallet },
        ...extraProviders,
        // Keep Rive out of unit tests: the runtime never finishes loading.
        {
          provide: RIVE_RUNTIME_LOADER,
          useValue: () => new Promise<RiveRuntime>(() => undefined),
        },
      ],
    });
    fixture = TestBed.createComponent(CardPage);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('card', resolution);
    if (demo !== undefined) {
      fixture.componentRef.setInput('demo', demo);
    }
    await fixture.whenStable();
  }

  const button = (label: RegExp): HTMLButtonElement => {
    const found = [...el.querySelectorAll('button')].find((b) =>
      label.test(b.textContent ?? ''),
    );
    if (!found) throw new Error(`No button matching ${label}`);
    return found;
  };

  const click = async (label: RegExp): Promise<void> => {
    button(label).click();
    await fixture.whenStable();
  };

  const announcement = (): string =>
    el.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? '';

  const cardText = (): string =>
    el.querySelector('lc-loyalty-card .visually-hidden')?.textContent?.trim() ??
    '';

  it('renders the card without the demo bar by default', async () => {
    await render(found(6));
    expect(el.querySelector('lc-rive-card')).not.toBeNull();
    expect(el.querySelector('lc-demo-bar')).toBeNull();
    expect(cardText()).toBe('6 tampons sur 10');
  });

  it('shows the demo bar with ?demo', async () => {
    await render(found(6), '');
    expect(el.querySelector('lc-demo-bar')).not.toBeNull();
    expect(button(/Direction : Artisanale/)).toBeTruthy();
  });

  it('adds a stamp and announces it', async () => {
    await render(found(6), '');
    await click(/\+1 coche/);
    expect(cardText()).toBe('7 tampons sur 10');
    expect(announcement()).toBe('7 tampons sur 10');
  });

  it('announces a complete card and disables the button at the last stamp', async () => {
    await render(found(6), '');
    for (let i = 6; i < 10; i++) {
      await click(/\+1 coche/);
    }
    expect(cardText()).toBe('10 tampons sur 10');
    expect(announcement()).toBe('Carte complète');
    expect(button(/\+1 coche/).disabled).toBe(true);
  });

  it('starts a new card from zero', async () => {
    await render(found(10), '');
    await click(/Nouvelle carte/);
    expect(cardText()).toBe('0 tampons sur 10');
    expect(button(/\+1 coche/).disabled).toBe(false);
  });

  it('switches direction and merchant', async () => {
    await render(found(6), '');
    await click(/Direction/);
    expect(button(/Direction : Premium/)).toBeTruthy();
    await click(/Commerce suivant/);
    expect(el.querySelector('h1')?.textContent).toContain('Le Fournil');
    expect(cardText()).toBe('0 tampons sur 10');
  });

  it('switches to the first merchant after the last one', async () => {
    await render(found(6), '');
    await click(/Commerce suivant/);
    await click(/Commerce suivant/);
    expect(el.querySelector('h1')?.textContent).toContain('Café Lumière');
  });

  describe('after a stamp QR code', () => {
    async function renderAdded(added: string | undefined): Promise<string> {
      await render(found(6));
      if (added !== undefined) {
        fixture.componentRef.setInput('added', added);
        await fixture.whenStable();
      }
      return (
        el.querySelector('.page__added[role="status"]')?.textContent?.trim() ??
        ''
      );
    }

    it('announces several stamps', async () => {
      expect(await renderAdded('2')).toBe('+2 coches');
    });

    it('announces a single stamp', async () => {
      expect(await renderAdded('1')).toBe('+1 coche');
    });

    it('announces a full card when nothing was added', async () => {
      expect(await renderAdded('0')).toBe('Carte complète');
    });

    it('shows nothing without ?added', async () => {
      expect(await renderAdded(undefined)).toBe('');
    });

    it('shows nothing with a malformed ?added', async () => {
      expect(await renderAdded('abc')).toBe('');
    });
  });

  it('shows a not-found message for an unknown card', async () => {
    await render({ status: 'not-found' });
    expect(el.querySelector('h1')?.textContent).toBe('Carte introuvable');
  });

  it('shows an error when the service is unavailable', async () => {
    await render({ status: 'unavailable' });
    expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      'Service momentanément indisponible, réessayez dans un instant.',
    );
  });

  describe('Google Wallet', () => {
    const walletButton = (): HTMLButtonElement | null =>
      el.querySelector('lc-google-wallet-button button');

    function userAgent(value: string): void {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(value);
    }

    it('is not offered for a demo card', async () => {
      userAgent(ANDROID_UA);
      await render(found(2));
      expect(walletButton()).toBeNull();
    });

    it('adds an API card from an Android browser', async () => {
      userAgent(ANDROID_UA);
      await render(found(2, API_TOKEN));
      const button = walletButton();
      expect(button?.getAttribute('aria-label')).toBe(
        'Ajouter à Google Wallet',
      );

      button?.click();
      await fixture.whenStable();
      expect(walletButton()?.disabled).toBe(true);
      const http = TestBed.inject(HttpTestingController);
      const request = http.expectOne(
        `http://api.test/api/cards/${API_TOKEN}/google-wallet`,
      );
      expect(request.request.method).toBe('POST');
      request.flush(
        { saveUrl: 'https://pay.google.com/gp/v/save/jwt' },
        { status: 201, statusText: 'Created' },
      );
      await vi.waitFor(() =>
        expect(openGoogleWallet).toHaveBeenCalledWith(
          'https://pay.google.com/gp/v/save/jwt',
        ),
      );
      http.verify();
    });

    it('shows an error when the save link cannot be created', async () => {
      userAgent(ANDROID_UA);
      await render(found(2, API_TOKEN));

      walletButton()?.click();
      TestBed.inject(HttpTestingController)
        .expectOne(`http://api.test/api/cards/${API_TOKEN}/google-wallet`)
        .flush(null, { status: 503, statusText: 'Service Unavailable' });
      await vi.waitFor(() =>
        expect(
          el.querySelector('lc-google-wallet-button [role="alert"]'),
        ).not.toBeNull(),
      );
      await fixture.whenStable();

      expect(openGoogleWallet).not.toHaveBeenCalled();
      expect(
        el
          .querySelector('lc-google-wallet-button [role="alert"]')
          ?.textContent?.trim(),
      ).toBe("Impossible d'ajouter la carte à Google Wallet pour le moment");
      expect(walletButton()?.disabled).toBe(false);
      expect(el.querySelector('lc-rive-card')).not.toBeNull();
    });

    it('is hidden on iPhone', async () => {
      userAgent(IPHONE_UA);
      await render(found(2, API_TOKEN));
      expect(walletButton()).toBeNull();
    });

    it('is absent from the server render', async () => {
      userAgent(ANDROID_UA);
      await render(found(2, API_TOKEN), undefined, [
        { provide: PLATFORM_ID, useValue: 'server' },
      ]);
      expect(walletButton()).toBeNull();
    });
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  RIVE_RUNTIME_LOADER,
  RiveRuntime,
} from '@nx-angular-workspace/loyalty-card-ui-card';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { CardResolution } from './card-resolution';
import { CardPage } from './card-page';

const DEMO_THEMES = [
  MOCK_MERCHANT_THEMES.lumiere,
  MOCK_MERCHANT_THEMES.pizzapero,
  MOCK_MERCHANT_THEMES.fournil,
];

function found(stamps: number): CardResolution {
  return {
    status: 'found',
    card: {
      token: 'demo-pizzapero',
      stamps,
      theme: MOCK_MERCHANT_THEMES.pizzapero,
    },
    demoThemes: DEMO_THEMES,
  };
}

describe('CardPage', () => {
  let fixture: ComponentFixture<CardPage>;
  let el: HTMLElement;

  async function render(
    resolution: CardResolution,
    demo?: string,
  ): Promise<void> {
    TestBed.configureTestingModule({
      imports: [CardPage],
      providers: [
        provideRouter([]),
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
});

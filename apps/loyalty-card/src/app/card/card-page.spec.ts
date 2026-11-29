import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  RIVE_RUNTIME_LOADER,
  RiveRuntime,
} from '@nx-angular-workspace/loyalty-card-ui-card';
import { CardPage } from './card-page';
import { findMockCard } from './mock-cards';

describe('CardPage', () => {
  let fixture: ComponentFixture<CardPage>;
  let el: HTMLElement;

  async function render(token: string, demo?: string): Promise<void> {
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
    fixture.componentRef.setInput('card', findMockCard(token));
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
    await render('demo-pizzapero');
    expect(el.querySelector('lc-rive-card')).not.toBeNull();
    expect(el.querySelector('lc-demo-bar')).toBeNull();
    expect(cardText()).toBe('6 tampons sur 10');
  });

  it('shows the demo bar with ?demo', async () => {
    await render('demo-pizzapero', '');
    expect(el.querySelector('lc-demo-bar')).not.toBeNull();
    expect(button(/Direction : Artisanale/)).toBeTruthy();
  });

  it('adds a stamp and announces it', async () => {
    await render('demo-pizzapero', '');
    await click(/\+1 coche/);
    expect(cardText()).toBe('7 tampons sur 10');
    expect(announcement()).toBe('7 tampons sur 10');
  });

  it('announces a complete card and disables the button at the last stamp', async () => {
    await render('demo-pizzapero', '');
    for (let i = 6; i < 10; i++) {
      await click(/\+1 coche/);
    }
    expect(cardText()).toBe('10 tampons sur 10');
    expect(announcement()).toBe('Carte complète');
    expect(button(/\+1 coche/).disabled).toBe(true);
  });

  it('starts a new card from zero', async () => {
    await render('demo-pizzapero-complete', '');
    await click(/Nouvelle carte/);
    expect(cardText()).toBe('0 tampons sur 10');
    expect(button(/\+1 coche/).disabled).toBe(false);
  });

  it('switches direction and merchant', async () => {
    await render('demo-pizzapero', '');
    await click(/Direction/);
    expect(button(/Direction : Premium/)).toBeTruthy();
    await click(/Commerce suivant/);
    expect(el.querySelector('h1')?.textContent).toContain('Le Fournil');
    expect(cardText()).toBe('0 tampons sur 10');
  });

  it('shows a not-found message for an unknown card', async () => {
    await render('nope');
    expect(el.querySelector('h1')?.textContent).toBe('Carte introuvable');
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GoogleWalletButton } from './google-wallet-button';

describe('GoogleWalletButton', () => {
  let fixture: ComponentFixture<GoogleWalletButton>;
  let el: HTMLElement;

  const button = (): HTMLButtonElement => {
    const found = el.querySelector('button');
    if (!found) throw new Error('No button');
    return found;
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [GoogleWalletButton] });
    fixture = TestBed.createComponent(GoogleWalletButton);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('is a labelled button showing the official badge', () => {
    expect(button().type).toBe('button');
    expect(button().getAttribute('aria-label')).toBe('Ajouter à Google Wallet');
    const img = button().querySelector('img');
    expect(img?.getAttribute('src')).toBe(
      '/google-wallet/fr-add-to-google-wallet.svg',
    );
    expect(img?.getAttribute('alt')).toBe('');
  });

  it('emits add on click', () => {
    const add = vi.fn();
    fixture.componentInstance.add.subscribe(add);

    button().click();

    expect(add).toHaveBeenCalledOnce();
  });

  it('is disabled with a preparing message while busy', async () => {
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    expect(button().disabled).toBe(true);
    expect(el.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Préparation de votre carte…',
    );
  });

  it('shows the error as an alert', async () => {
    expect(el.querySelector('[role="alert"]')).toBeNull();

    fixture.componentRef.setInput('error', 'Impossible');
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      'Impossible',
    );
  });
});

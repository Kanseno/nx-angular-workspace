import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { LoyaltyCard } from './loyalty-card';

describe('LoyaltyCard', () => {
  let fixture: ComponentFixture<LoyaltyCard>;
  let el: HTMLElement;

  async function render(
    stamps: number,
    theme = MOCK_MERCHANT_THEMES.fournil,
  ): Promise<void> {
    fixture.componentRef.setInput('theme', theme);
    fixture.componentRef.setInput('stamps', stamps);
    await fixture.whenStable();
  }

  const text = (selector: string): string =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LoyaltyCard] });
    fixture = TestBed.createComponent(LoyaltyCard);
    el = fixture.nativeElement;
  });

  it('shows the merchant name as a heading and the reward', async () => {
    await render(3);
    expect(text('h2')).toBe('Le Fournil d’Élise');
    expect(text('.card__reward')).toContain('Une viennoiserie offerte');
  });

  it('shows the stamp count visually and for screen readers', async () => {
    await render(3);
    expect(text('.card__count')).toBe('3/10');
    expect(text('.visually-hidden')).toBe('3 tampons sur 10');
  });

  it('draws one slot per required stamp, filled ones first', async () => {
    await render(3);
    const slots = [...el.querySelectorAll('.stamp')];
    expect(slots).toHaveLength(10);
    expect(slots.map((s) => s.classList.contains('stamp--filled'))).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(el.querySelector('.card__stamps')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('uses the merchant stamp count', async () => {
    await render(2, MOCK_MERCHANT_THEMES.lumiere);
    expect(el.querySelectorAll('.stamp')).toHaveLength(8);
    expect(text('.card__count')).toBe('2/8');
  });

  it('tells how many stamps are left, with singular and plural', async () => {
    await render(3);
    expect(text('.card__status')).toBe(
      'Encore 7 tampons avant votre récompense',
    );
    await render(9);
    expect(text('.card__status')).toBe(
      'Encore 1 tampon avant votre récompense',
    );
  });

  it('announces a completed card', async () => {
    await render(10);
    expect(text('.card__status')).toBe('Votre récompense est prête !');
  });

  it('clamps out-of-range stamp counts', async () => {
    await render(42);
    expect(text('.card__count')).toBe('10/10');
    await render(-1);
    expect(text('.card__count')).toBe('0/10');
  });

  it('exposes the merchant colors as CSS custom properties', async () => {
    await render(3, MOCK_MERCHANT_THEMES.lumiere);
    expect(el.style.getPropertyValue('--lc-color-primary')).toBe('#f2b84b');
    expect(el.style.getPropertyValue('--lc-color-surface')).toBe('#16293b');
  });

  it('renders the merchant logo as decorative next to the name', async () => {
    await render(3);
    const logo = el.querySelector('img');
    expect(logo?.getAttribute('src')).toBe('/merchants/fournil.svg');
    expect(logo?.getAttribute('alt')).toBe('');
  });
});

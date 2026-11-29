import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { MerchantSummary } from '@nx-angular-workspace/backoffice-util-merchants';
import { MerchantTable } from './merchant-table';

const MERCHANTS: MerchantSummary[] = [
  {
    id: 'lumiere',
    name: 'Café Lumière',
    template: 'premium',
    active: true,
    logoUrl: '/api/merchant-logos/lumiere-a1b2c3.png',
  },
  {
    id: 'chez-margot',
    name: 'Chez Margot',
    template: 'artisanale',
    active: false,
    logoUrl: null,
  },
];

describe('MerchantTable', () => {
  let fixture: ComponentFixture<MerchantTable>;
  let el: HTMLElement;

  async function render(pendingIds: string[] = []): Promise<void> {
    fixture = TestBed.createComponent(MerchantTable);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('merchants', MERCHANTS);
    fixture.componentRef.setInput('pendingIds', pendingIds);
    await fixture.whenStable();
  }

  const switchOf = (name: string): HTMLButtonElement =>
    el.querySelector(
      `[role="switch"][aria-label="Actif : ${name}"]`,
    ) as HTMLButtonElement;

  it('lists the merchants with name, template and logo', async () => {
    await render();

    const rows = [...el.querySelectorAll('tbody tr')];
    expect(rows.map((r) => r.querySelector('th')?.textContent?.trim())).toEqual(
      ['Café Lumière', 'Chez Margot'],
    );
    expect(rows[0].textContent).toContain('Premium');
    expect(rows[1].textContent).toContain('Artisanale');
    expect(rows[0].querySelector('img')?.getAttribute('src')).toBe(
      '/api/merchant-logos/lumiere-a1b2c3.png',
    );
    expect(rows[1].querySelector('img')).toBeNull();
  });

  it('renders an accessible switch named after the merchant', async () => {
    await render();

    expect(switchOf('Café Lumière').getAttribute('aria-checked')).toBe('true');
    expect(switchOf('Chez Margot').getAttribute('aria-checked')).toBe('false');
  });

  it('emits activeChange with the opposite value', async () => {
    await render();
    const changes: { id: string; active: boolean }[] = [];
    fixture.componentInstance.activeChange.subscribe((c) => changes.push(c));

    switchOf('Chez Margot').click();

    expect(changes).toEqual([{ id: 'chez-margot', active: true }]);
  });

  it('disables the switch of a pending merchant', async () => {
    await render(['lumiere']);

    expect(switchOf('Café Lumière').disabled).toBe(true);
    expect(switchOf('Chez Margot').disabled).toBe(false);
  });

  it('emits edit and delete with accessible button names', async () => {
    await render();
    const edits: string[] = [];
    const deletes: MerchantSummary[] = [];
    fixture.componentInstance.edit.subscribe((id) => edits.push(id));
    fixture.componentInstance.delete.subscribe((m) => deletes.push(m));
    const buttons = [...el.querySelectorAll('tbody tr')][1].querySelectorAll(
      '.actions button',
    );

    expect(buttons[0].textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Modifier Chez Margot',
    );
    (buttons[0] as HTMLButtonElement).click();
    (buttons[1] as HTMLButtonElement).click();

    expect(edits).toEqual(['chez-margot']);
    expect(deletes).toEqual([MERCHANTS[1]]);
  });
});

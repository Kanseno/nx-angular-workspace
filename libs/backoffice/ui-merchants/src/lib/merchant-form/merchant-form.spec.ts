import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { MerchantFormValue } from '@nx-angular-workspace/backoffice-util-merchants';
import { MerchantForm } from './merchant-form';

const EMPTY: MerchantFormValue = {
  name: '',
  template: 'premium',
  active: false,
  logo: null,
};

describe('MerchantForm', () => {
  let fixture: ComponentFixture<MerchantForm>;
  let el: HTMLElement;
  let submitted: MerchantFormValue[];

  async function render(
    initial: MerchantFormValue = EMPTY,
    mode: 'create' | 'edit' = 'create',
    logoUrl: string | null = null,
  ): Promise<void> {
    fixture = TestBed.createComponent(MerchantForm);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('initial', initial);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('logoUrl', logoUrl);
    submitted = [];
    fixture.componentInstance.submitted.subscribe((v) => submitted.push(v));
    await fixture.whenStable();
  }

  const nameInput = (): HTMLInputElement =>
    el.querySelector('input[type="text"]') as HTMLInputElement;

  async function type(input: HTMLInputElement, value: string): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    (el.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  async function chooseFile(file: File): Promise<void> {
    const input = el.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('labels the name field', async () => {
    await render();

    const label = el.querySelector(`label[for="${nameInput().id}"]`);
    expect(label?.textContent?.trim()).toBe('Nom du restaurant');
  });

  it('does not submit with an empty name and explains why', async () => {
    await render();
    await type(nameInput(), '   ');

    await submitForm();

    expect(submitted).toEqual([]);
    expect(nameInput().getAttribute('aria-invalid')).toBe('true');
    const errorId = nameInput().getAttribute('aria-describedby')?.split(' ')[1];
    expect(el.querySelector(`#${errorId}`)?.textContent).toBe(
      'Le nom est obligatoire.',
    );
  });

  it('submits the trimmed value with the chosen template', async () => {
    await render();
    await type(nameInput(), '  Chez Margot ');
    const artisanale = [...el.querySelectorAll('label.choice')]
      .find((l) => l.textContent?.includes('Artisanale'))
      ?.querySelector('input') as HTMLInputElement;
    artisanale.click();
    await fixture.whenStable();

    await submitForm();

    expect(submitted).toEqual([
      {
        name: 'Chez Margot',
        template: 'artisanale',
        active: false,
        logo: null,
      },
    ]);
  });

  it('refuses an SVG logo with a message', async () => {
    await render({ ...EMPTY, name: 'Chez Margot' });

    await chooseFile(
      new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }),
    );
    await submitForm();

    expect(submitted).toEqual([]);
    const fileInput = el.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(fileInput.getAttribute('aria-invalid')).toBe('true');
    const errorId = fileInput.getAttribute('aria-describedby')?.split(' ')[1];
    expect(el.querySelector(`#${errorId}`)?.textContent).toMatch(
      /PNG, un JPEG ou un WebP/,
    );
  });

  it('submits a PNG logo', async () => {
    await render({ ...EMPTY, name: 'Chez Margot' });
    const file = new File(['png'], 'logo.png', { type: 'image/png' });

    await chooseFile(file);
    await submitForm();

    expect(submitted[0]?.logo).toBe(file);
  });

  it("removes the current logo in edit mode with 'remove'", async () => {
    await render(
      { name: 'Café Lumière', template: 'premium', active: true, logo: 'keep' },
      'edit',
      '/api/merchant-logos/lumiere-a1b2c3.png',
    );
    expect(el.querySelector('bo-logo-field img')?.getAttribute('src')).toBe(
      '/api/merchant-logos/lumiere-a1b2c3.png',
    );

    const remove = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Retirer le logo',
    ) as HTMLButtonElement;
    remove.click();
    await fixture.whenStable();
    await submitForm();

    expect(submitted[0]?.logo).toBe('remove');
  });

  it('shows the active switch only in edit mode', async () => {
    await render();
    expect(el.querySelector('input[role="switch"]')).toBeNull();

    await render({ ...EMPTY, name: 'X', active: true }, 'edit');
    const toggle = el.querySelector('input[role="switch"]') as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    toggle.click();
    await fixture.whenStable();
    await submitForm();
    expect(submitted[0]?.active).toBe(false);
  });
});

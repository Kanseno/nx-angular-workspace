import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  createMerchant,
  updateMerchant,
} from '@nx-angular-workspace/api-client-ts';
import {
  Answers,
  listOf,
  merchantDto,
  storeProviders,
} from '../testing.spec-helpers';
import { MerchantEditPage } from './merchant-edit-page';

describe('MerchantEditPage', () => {
  let fixture: ComponentFixture<MerchantEditPage>;
  let el: HTMLElement;
  let calls: { fn: unknown; params: unknown }[];
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render(answers: Answers, id?: string): Promise<void> {
    calls = [];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), ...storeProviders(answers, calls)],
    });
    navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    fixture = TestBed.createComponent(MerchantEditPage);
    el = fixture.nativeElement;
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
  }

  async function submitWithName(name: string): Promise<void> {
    const input = el.querySelector('input[type="text"]') as HTMLInputElement;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    (el.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  it('creates a merchant and goes back to the list', async () => {
    const answers = listOf([]);
    answers.set(createMerchant, () =>
      merchantDto({ id: 'chez-margot', name: 'Chez Margot', active: false }),
    );
    await render(answers);
    expect(el.querySelector('h1')?.textContent).toBe('Ajouter un restaurant');

    await submitWithName('Chez Margot');

    expect(calls.find((c) => c.fn === createMerchant)?.params).toEqual({
      body: { name: 'Chez Margot', template: 'premium' },
    });
    expect(navigate).toHaveBeenCalledWith(['/restaurants']);
  });

  it('edits an existing merchant', async () => {
    const answers = listOf([merchantDto()]);
    answers.set(updateMerchant, () => merchantDto({ name: 'Café Lumière 2' }));
    await render(answers, 'lumiere');

    expect(el.querySelector('h1')?.textContent).toBe(
      'Modifier « Café Lumière »',
    );
    expect(
      (el.querySelector('input[type="text"]') as HTMLInputElement).value,
    ).toBe('Café Lumière');

    await submitWithName('Café Lumière 2');

    expect(calls.find((c) => c.fn === updateMerchant)?.params).toEqual({
      id: 'lumiere',
      body: { name: 'Café Lumière 2', template: 'premium', active: true },
    });
    expect(navigate).toHaveBeenCalledWith(['/restaurants']);
  });

  it('stays on the page and shows the server error', async () => {
    const answers = listOf([]);
    answers.set(createMerchant, () => new HttpErrorResponse({ status: 500 }));
    await render(answers);

    await submitWithName('Chez Margot');

    expect(el.querySelector('[role="alert"]')?.textContent).toBe(
      'Erreur du serveur (500). Réessayez.',
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('says when the merchant does not exist', async () => {
    await render(listOf([]), 'nope');

    expect(el.textContent).toContain('n’existe pas ou a été supprimé');
  });
});

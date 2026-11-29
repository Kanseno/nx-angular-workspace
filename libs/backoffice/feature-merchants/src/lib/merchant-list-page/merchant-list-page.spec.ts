import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  deleteMerchant,
  listMerchants,
} from '@nx-angular-workspace/api-client-ts';
import {
  Answers,
  listOf,
  merchantDto,
  storeProviders,
} from '../testing.spec-helpers';
import { MerchantListPage } from './merchant-list-page';

describe('MerchantListPage', () => {
  let fixture: ComponentFixture<MerchantListPage>;
  let el: HTMLElement;

  async function render(answers: Answers): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), ...storeProviders(answers)],
    });
    fixture = TestBed.createComponent(MerchantListPage);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
  }

  afterEach(() => el.remove());

  const button = (text: string): HTMLButtonElement =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.replace(/\s+/g, ' ').trim() === text,
    ) as HTMLButtonElement;

  it('lists the merchants', async () => {
    await render(listOf([merchantDto()]));

    expect(el.querySelector('h1')?.textContent).toBe('Restaurants');
    expect(el.querySelector('tbody th')?.textContent?.trim()).toBe(
      'Café Lumière',
    );
    expect(
      el.querySelector('a[href="/restaurants/nouveau"]')?.textContent,
    ).toBe('Ajouter');
  });

  it('says when there is no merchant', async () => {
    await render(listOf([]));

    expect(el.textContent).toContain('Aucun restaurant.');
  });

  it('explains how to start the API when it cannot be reached', async () => {
    await render(
      new Map([[listMerchants, () => new HttpErrorResponse({ status: 0 })]]),
    );

    expect(el.querySelector('[role="alert"]')?.textContent).toBe(
      'API injoignable — lancez `npx nx serve api`.',
    );
  });

  it('deletes a merchant after confirmation', async () => {
    const answers = listOf([merchantDto()]);
    answers.set(deleteMerchant, () => undefined);
    await render(answers);

    button('Supprimer Café Lumière').click();
    await fixture.whenStable();
    const dialog = el.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Supprimer « Café Lumière » ?');
    expect(dialog.textContent).toContain('ne s’afficheront plus');

    button('Supprimer').click();
    await fixture.whenStable();

    expect(el.textContent).toContain('Aucun restaurant.');
    expect(dialog.open).toBe(false);
  });

  it('announces a failed switch in the live region', async () => {
    const answers = listOf([merchantDto()]);
    await render(answers);

    (el.querySelector('[role="switch"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain(
      '« Café Lumière » n’a pas pu être modifié.',
    );
    expect(
      el.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
    ).toBe('true');
  });
});

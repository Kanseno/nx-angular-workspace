import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

@Component({
  imports: [ConfirmDialog],
  template: `
    <button type="button" id="trigger" (click)="open.set(true)">
      Supprimer
    </button>
    <bo-confirm-dialog
      title="Supprimer « Café Lumière » ?"
      message="Ses cartes ne s’afficheront plus."
      [open]="open()"
      (confirmed)="confirmed = confirmed + 1; open.set(false)"
      (cancelled)="cancelled = cancelled + 1; open.set(false)"
    />
  `,
})
class Host {
  readonly open = signal(false);
  confirmed = 0;
  cancelled = 0;
}

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<Host>;
  let el: HTMLElement;

  const button = (label: string): HTMLButtonElement =>
    [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label && b.id !== 'trigger',
    ) as HTMLButtonElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
    const trigger = el.querySelector<HTMLButtonElement>('#trigger');
    trigger?.focus();
    trigger?.click();
    await fixture.whenStable();
  });

  afterEach(() => el.remove());

  it('opens labelled by its title, with focus on « Annuler »', () => {
    const dialog = el.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    const titleId = dialog.getAttribute('aria-labelledby') as string;
    expect(el.querySelector(`#${titleId}`)?.textContent).toBe(
      'Supprimer « Café Lumière » ?',
    );
    expect(document.activeElement).toBe(button('Annuler'));
  });

  it('emits cancelled and gives the focus back to the trigger', async () => {
    button('Annuler').click();
    await fixture.whenStable();

    expect(fixture.componentInstance.cancelled).toBe(1);
    expect((el.querySelector('dialog') as HTMLDialogElement).open).toBe(false);
    expect(document.activeElement?.id).toBe('trigger');
  });

  it('emits confirmed', async () => {
    button('Supprimer').click();
    await fixture.whenStable();

    expect(fixture.componentInstance.confirmed).toBe(1);
  });
});

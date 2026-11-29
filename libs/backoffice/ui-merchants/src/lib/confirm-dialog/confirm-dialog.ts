import { DOCUMENT } from '@angular/common';
import {
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

let nextId = 0;

/**
 * Modal confirmation on a native `<dialog>`. Focus goes to « Annuler » when it opens and back to
 * the element that had it when it closes.
 */
@Component({
  selector: 'bo-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly open = input(false);
  readonly confirmLabel = input('Supprimer');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly titleId = `bo-confirm-title-${nextId}`;
  protected readonly messageId = `bo-confirm-message-${nextId++}`;

  private readonly document = inject(DOCUMENT);
  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly cancelButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('cancelButton');
  private returnFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.show(dialog);
      } else if (!this.open() && dialog.open) {
        this.hide(dialog);
      }
    });
  }

  protected confirm(): void {
    this.confirmed.emit();
  }

  protected cancel(): void {
    this.cancelled.emit();
  }

  /** Escape key: let the parent close the dialog through `open`. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  private show(dialog: HTMLDialogElement): void {
    const active = this.document.activeElement;
    this.returnFocus = active instanceof HTMLElement ? active : null;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    this.cancelButton().nativeElement.focus();
  }

  private hide(dialog: HTMLDialogElement): void {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    if (this.returnFocus?.isConnected) {
      this.returnFocus.focus();
    }
    this.returnFocus = null;
  }
}

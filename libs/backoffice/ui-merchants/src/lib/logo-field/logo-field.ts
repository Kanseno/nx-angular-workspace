import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  model,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import {
  LOGO_TYPES,
  MerchantFormValue,
} from '@nx-angular-workspace/backoffice-util-merchants';

type LogoValue = MerchantFormValue['logo'];

let nextId = 0;

/** Logo picker with preview: choose, replace or remove. Bind it with `[formField]`. */
@Component({
  selector: 'bo-logo-field',
  templateUrl: './logo-field.html',
  styleUrl: './logo-field.scss',
})
export class LogoField implements FormValueControl<LogoValue> {
  readonly value = model<LogoValue>(null);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  /** Current logo of the merchant (edit mode). */
  readonly currentUrl = input<string | null>(null);

  protected readonly inputId = `bo-logo-input-${nextId}`;
  protected readonly hintId = `bo-logo-hint-${nextId}`;
  protected readonly errorId = `bo-logo-error-${nextId++}`;
  protected readonly accept = LOGO_TYPES.join(',');

  private readonly fileInput =
    viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  /** Object URL of a newly chosen, acceptable file (revoked when it changes). */
  private readonly objectUrl = computed(() => {
    const value = this.value();
    return value instanceof File &&
      LOGO_TYPES.includes(value.type) &&
      typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(value)
      : null;
  });

  protected readonly previewUrl = computed(
    () =>
      this.objectUrl() ?? (this.value() === 'keep' ? this.currentUrl() : null),
  );
  protected readonly hasLogo = computed(
    () => this.value() instanceof File || this.value() === 'keep',
  );
  protected readonly canRestore = computed(
    () => this.value() === 'remove' && this.currentUrl() !== null,
  );
  protected readonly describedBy = computed(() =>
    this.errors().length ? `${this.hintId} ${this.errorId}` : this.hintId,
  );

  constructor() {
    effect((onCleanup) => {
      const url = this.objectUrl();
      if (url) {
        onCleanup(() => URL.revokeObjectURL(url));
      }
    });
  }

  protected onFileChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.value.set(file);
    }
  }

  protected remove(): void {
    this.fileInput().nativeElement.value = '';
    this.value.set(this.currentUrl() ? 'remove' : null);
  }

  protected restore(): void {
    this.value.set('keep');
  }
}

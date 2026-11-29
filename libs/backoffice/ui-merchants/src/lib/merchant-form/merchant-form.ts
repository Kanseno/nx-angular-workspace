import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  submit,
  validate,
} from '@angular/forms/signals';
import {
  CARD_TEMPLATE_LABELS,
  CardTemplate,
  logoFileError,
  MAX_NAME_LENGTH,
  MerchantFormValue,
} from '@nx-angular-workspace/backoffice-util-merchants';
import { LogoField } from '../logo-field/logo-field';

let nextId = 0;

/** Create / edit form of a merchant. Emits the trimmed value once valid. */
@Component({
  selector: 'bo-merchant-form',
  imports: [FormField, LogoField],
  templateUrl: './merchant-form.html',
  styleUrl: './merchant-form.scss',
})
export class MerchantForm {
  readonly initial = input.required<MerchantFormValue>();
  readonly mode = input<'create' | 'edit'>('create');
  /** Current logo (edit mode). */
  readonly logoUrl = input<string | null>(null);
  readonly saving = input(false);

  readonly submitted = output<MerchantFormValue>();

  protected readonly templates = Object.entries(CARD_TEMPLATE_LABELS) as [
    CardTemplate,
    string,
  ][];
  protected readonly ids = {
    name: `bo-merchant-name-${nextId}`,
    nameHint: `bo-merchant-name-hint-${nextId}`,
    nameError: `bo-merchant-name-error-${nextId}`,
    active: `bo-merchant-active-${nextId++}`,
  };

  /** Restarts from `initial` whenever the parent provides a new one. */
  protected readonly model = linkedSignal<MerchantFormValue>(() => ({
    ...this.initial(),
  }));

  protected readonly merchantForm = form(this.model, (path) => {
    validate(path.name, ({ value }) =>
      value().trim() === ''
        ? { kind: 'required', message: 'Le nom est obligatoire.' }
        : null,
    );
    maxLength(path.name, MAX_NAME_LENGTH, {
      message: `${MAX_NAME_LENGTH} caractères maximum.`,
    });
    validate(path.logo, ({ value }) => {
      const logo = value();
      const message = logo instanceof File ? logoFileError(logo) : null;
      return message ? { kind: 'logo', message } : null;
    });
  });

  protected readonly nameErrors = computed(() => {
    const name = this.merchantForm.name();
    return name.touched() ? name.errors() : [];
  });
  protected readonly nameDescribedBy = computed(() =>
    this.nameErrors().length
      ? `${this.ids.nameHint} ${this.ids.nameError}`
      : this.ids.nameHint,
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const valid = await submit(this.merchantForm, async () => {
      const value = this.model();
      this.submitted.emit({ ...value, name: value.name.trim() });
      return undefined;
    });
    if (!valid) {
      this.focusFirstInvalid();
    }
  }

  private focusFirstInvalid(): void {
    queueMicrotask(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus(),
    );
  }
}

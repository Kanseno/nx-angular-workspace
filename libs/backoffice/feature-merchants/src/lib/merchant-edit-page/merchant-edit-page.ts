import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MerchantsStore } from '@nx-angular-workspace/backoffice-data-access-merchants';
import { MerchantForm } from '@nx-angular-workspace/backoffice-ui-merchants';
import type { MerchantFormValue } from '@nx-angular-workspace/backoffice-util-merchants';

const NEW_MERCHANT: MerchantFormValue = {
  name: '',
  template: 'premium',
  active: false,
  logo: null,
};

/** `/restaurants/nouveau` and `/restaurants/:id`. */
@Component({
  selector: 'bo-merchant-edit-page',
  imports: [MerchantForm, RouterLink],
  templateUrl: './merchant-edit-page.html',
  styleUrl: './merchant-edit-page.scss',
})
export class MerchantEditPage {
  /** Route parameter; absent when creating. */
  readonly id = input<string | undefined>(undefined);

  protected readonly store = inject(MerchantsStore);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly mode = computed(() =>
    this.id() === undefined ? 'create' : 'edit',
  );
  protected readonly merchant = computed(() => {
    const id = this.id();
    return id === undefined ? null : (this.store.entityMap()[id] ?? null);
  });
  protected readonly initial = computed<MerchantFormValue | null>(() => {
    if (this.mode() === 'create') {
      return NEW_MERCHANT;
    }
    const merchant = this.merchant();
    return merchant
      ? {
          name: merchant.name,
          template: merchant.template,
          active: merchant.active,
          logo: merchant.logoUrl ? 'keep' : null,
        }
      : null;
  });
  protected readonly title = computed(() => {
    const merchant = this.merchant();
    if (this.mode() === 'create') {
      return 'Ajouter un restaurant';
    }
    return merchant
      ? `Modifier « ${merchant.name} »`
      : 'Modifier un restaurant';
  });

  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  constructor() {
    afterNextRender(() => this.heading().nativeElement.focus());
  }

  protected async submit(value: MerchantFormValue): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      const id = this.id();
      if (id === undefined) {
        await this.store.create(value);
      } else {
        await this.store.save(id, value);
      }
      await this.router.navigate(['/restaurants']);
    } catch (error: unknown) {
      this.error.set(
        error instanceof Error ? error.message : 'Erreur inattendue.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}

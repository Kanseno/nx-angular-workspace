import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MerchantsStore } from '@nx-angular-workspace/backoffice-data-access-merchants';
import {
  ConfirmDialog,
  MerchantTable,
} from '@nx-angular-workspace/backoffice-ui-merchants';
import type { MerchantSummary } from '@nx-angular-workspace/backoffice-util-merchants';

/** `/restaurants`: every merchant, with its active switch, edit and delete actions. */
@Component({
  selector: 'bo-merchant-list-page',
  imports: [ConfirmDialog, MerchantTable, RouterLink],
  templateUrl: './merchant-list-page.html',
  styleUrl: './merchant-list-page.scss',
})
export class MerchantListPage {
  protected readonly store = inject(MerchantsStore);
  private readonly router = inject(Router);

  /** Merchant awaiting delete confirmation. */
  protected readonly toDelete = signal<MerchantSummary | null>(null);

  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  constructor() {
    // Single-page navigation: start reading from the page title.
    afterNextRender(() => this.heading().nativeElement.focus());
  }

  protected setActive(change: { id: string; active: boolean }): void {
    void this.store.setActive(change.id, change.active);
  }

  protected edit(id: string): void {
    void this.router.navigate(['/restaurants', id]);
  }

  protected async confirmDelete(): Promise<void> {
    const merchant = this.toDelete();
    this.toDelete.set(null);
    if (merchant) {
      await this.store.remove(merchant.id);
      this.heading().nativeElement.focus();
    }
  }
}

import { Component, input, output } from '@angular/core';
import {
  CARD_TEMPLATE_LABELS,
  MerchantSummary,
} from '@nx-angular-workspace/backoffice-util-merchants';

/** Merchants with their active switch and row actions. */
@Component({
  selector: 'bo-merchant-table',
  templateUrl: './merchant-table.html',
  styleUrl: './merchant-table.scss',
})
export class MerchantTable {
  readonly merchants = input.required<readonly MerchantSummary[]>();
  /** Merchants with a write in flight: their switch is disabled. */
  readonly pendingIds = input<readonly string[]>([]);

  readonly activeChange = output<{ id: string; active: boolean }>();
  readonly edit = output<string>();
  readonly delete = output<MerchantSummary>();

  protected readonly templateLabels = CARD_TEMPLATE_LABELS;

  protected isPending(id: string): boolean {
    return this.pendingIds().includes(id);
  }
}

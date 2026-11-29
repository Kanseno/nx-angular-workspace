import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import {
  MerchantTheme,
  merchantThemeCssVars,
} from '@nx-angular-workspace/loyalty-card-util-theme';

/**
 * Loyalty card for one customer, skinned by a merchant theme.
 * Presentational only: the stamp count is readable as text (no animation yet).
 */
@Component({
  selector: 'lc-loyalty-card',
  imports: [NgOptimizedImage],
  templateUrl: './loyalty-card.html',
  styleUrl: './loyalty-card.scss',
  host: {
    class: 'card',
    '[style]': 'cssVars()',
  },
})
export class LoyaltyCard {
  readonly theme = input.required<MerchantTheme>();
  /** Stamps earned so far; clamped to `[0, theme.stampsRequired]`. */
  readonly stamps = input.required<number>();

  protected readonly cssVars = computed(() =>
    merchantThemeCssVars(this.theme()),
  );
  protected readonly required = computed(() => this.theme().stampsRequired);
  protected readonly earned = computed(() =>
    Math.min(Math.max(Math.trunc(this.stamps()), 0), this.required()),
  );
  protected readonly remaining = computed(
    () => this.required() - this.earned(),
  );
  protected readonly slots = computed(() =>
    Array.from({ length: this.required() }, (_, i) => i < this.earned()),
  );
}

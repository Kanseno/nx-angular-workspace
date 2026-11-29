import { Component, computed, input, output } from '@angular/core';
import { CardStyle } from '@nx-angular-workspace/loyalty-card-util-theme';

const STYLE_LABELS: Readonly<Record<CardStyle, string>> = {
  premium: 'Premium',
  artisanale: 'Artisanale',
};

/** Demo controls (`?demo`): plays the card's moments without a real merchant. */
@Component({
  selector: 'lc-demo-bar',
  template: `
    <h2 id="demo-title" class="demo__title">Démo</h2>
    <div class="demo__actions">
      <button type="button" (click)="newCard.emit()">Nouvelle carte</button>
      <button
        type="button"
        [disabled]="!canAddStamp()"
        (click)="addStamp.emit()"
      >
        +1 coche
      </button>
      <button type="button" (click)="toggleStyle.emit()">
        Direction : {{ styleLabel() }}
      </button>
      <button type="button" (click)="nextMerchant.emit()">
        Commerce suivant
      </button>
    </div>
  `,
  styleUrl: './demo-bar.scss',
  host: { role: 'region', 'aria-labelledby': 'demo-title' },
})
export class DemoBar {
  readonly style = input.required<CardStyle>();
  /** `false` once the card is full: the "+1 coche" button is then disabled. */
  readonly canAddStamp = input(true);

  readonly newCard = output<void>();
  readonly addStamp = output<void>();
  readonly toggleStyle = output<void>();
  readonly nextMerchant = output<void>();

  protected readonly styleLabel = computed(() => STYLE_LABELS[this.style()]);
}

import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LoyaltyCard } from '@nx-angular-workspace/loyalty-card-ui-card';
import { merchantThemeCssVars } from '@nx-angular-workspace/loyalty-card-util-theme';
import { CustomerCard } from './mock-cards';

/** `/card/:token` — server-rendered, one per customer. */
@Component({
  selector: 'lc-card-page',
  imports: [LoyaltyCard, RouterLink],
  template: `
    @if (card(); as card) {
      <main class="page" [style]="cssVars()">
        <h1 class="visually-hidden">Ma carte fidélité {{ card.theme.name }}</h1>
        <lc-loyalty-card [theme]="card.theme" [stamps]="card.stamps" />
        <footer class="page__footer">
          <a routerLink="/mentions-legales">Mentions légales</a>
        </footer>
      </main>
    } @else {
      <main class="page page--neutral">
        <h1>Carte introuvable</h1>
        <p>
          Ce lien ne correspond à aucune carte. Scannez à nouveau le QR code en
          caisse.
        </p>
      </main>
    }
  `,
  styleUrl: './card-page.scss',
})
export class CardPage {
  /** Bound from the route resolver (`withComponentInputBinding`). */
  readonly card = input<CustomerCard | null>(null);

  protected readonly cssVars = computed(() => {
    const card = this.card();
    return card ? merchantThemeCssVars(card.theme) : null;
  });
}

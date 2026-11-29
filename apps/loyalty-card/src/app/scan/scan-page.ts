import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  Api,
  getStampCode,
  redeemStampCode,
} from '@nx-angular-workspace/api-client-ts';
import { readCardToken, saveCardToken } from './card-token-storage';

type ScanStatus = 'loading' | 'used' | 'expired' | 'invalid';

const MESSAGES: Readonly<Record<ScanStatus, string>> = {
  loading: 'Ajout de vos coches…',
  used: 'Ce QR code a déjà été utilisé',
  expired: 'Ce QR code a expiré, demandez-en un nouveau',
  invalid: 'QR code invalide ou service indisponible',
};

/** HTTP status of a failed redeem → what the customer reads. */
function statusOf(error: unknown): ScanStatus {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 409) {
      return 'used';
    }
    if (error.status === 410) {
      return 'expired';
    }
  }
  return 'invalid';
}

/**
 * `/scan/:code` — rendered in the browser only. Redeems the one-time code onto the customer's
 * card for this merchant, then replaces itself with `/card/<token>` so « back » cannot replay it.
 */
@Component({
  selector: 'lc-scan-page',
  imports: [RouterLink],
  template: `
    <main class="scan">
      <h1>{{ title() }}</h1>
      <p role="status">{{ message() }}</p>
      @if (status() !== 'loading') {
        <footer>
          <a routerLink="/">Accueil</a>
        </footer>
      }
    </main>
  `,
  styleUrl: './scan-page.scss',
})
export class ScanPage {
  /** Route parameter (`withComponentInputBinding`). */
  readonly code = input.required<string>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly status = signal<ScanStatus>('loading');
  protected readonly message = computed(() => MESSAGES[this.status()]);
  protected readonly title = computed(() =>
    this.status() === 'loading' ? 'Ajout de coches' : 'Coches non ajoutées',
  );

  constructor() {
    afterNextRender(() => void this.redeem());
  }

  private async redeem(): Promise<void> {
    try {
      const code = this.code();
      const stampCode = await this.api.invoke(getStampCode, { code });
      if (stampCode.status !== 'pending') {
        this.status.set(stampCode.status === 'redeemed' ? 'used' : 'expired');
        return;
      }
      const cardToken = readCardToken(stampCode.merchantId);
      const { card, added } = await this.api.invoke(redeemStampCode, {
        code,
        body: cardToken ? { cardToken } : {},
      });
      saveCardToken(card.merchantId, card.token);
      await this.router.navigate(['/card', card.token], {
        queryParams: { added },
        replaceUrl: true,
      });
    } catch (error: unknown) {
      this.status.set(statusOf(error));
    }
  }
}

import { NgOptimizedImage } from '@angular/common';
import { Component, input, output } from '@angular/core';

/** Official French badge, unmodified (Google Wallet brand guidelines). */
export const GOOGLE_WALLET_BADGE_SRC =
  '/google-wallet/fr-add-to-google-wallet.svg';

/** The official "Ajouter à Google Wallet" button. Presentation only. */
@Component({
  selector: 'lc-google-wallet-button',
  imports: [NgOptimizedImage],
  template: `
    <button
      type="button"
      class="wallet-button"
      aria-label="Ajouter à Google Wallet"
      [disabled]="busy()"
      [attr.aria-describedby]="busy() ? 'lc-google-wallet-status' : null"
      (click)="add.emit()"
    >
      <img [ngSrc]="badgeSrc" width="317" height="50" alt="" />
    </button>
    @if (busy()) {
      <p id="lc-google-wallet-status" class="wallet-message" role="status">
        Préparation de votre carte…
      </p>
    }
    @if (error(); as error) {
      <p class="wallet-message" role="alert">{{ error }}</p>
    }
  `,
  styleUrl: './google-wallet-button.scss',
})
export class GoogleWalletButton {
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly add = output<void>();

  protected readonly badgeSrc = GOOGLE_WALLET_BADGE_SRC;
}

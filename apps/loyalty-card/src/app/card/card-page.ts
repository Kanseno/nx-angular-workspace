import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  InjectionToken,
  input,
  linkedSignal,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Api,
  createGoogleWalletSaveLink,
} from '@nx-angular-workspace/api-client-ts';
import {
  CardAnimation,
  CardAnimationRequest,
  GoogleWalletButton,
  RiveCard,
} from '@nx-angular-workspace/loyalty-card-ui-card';
import {
  CardStyle,
  merchantThemeCssVars,
} from '@nx-angular-workspace/loyalty-card-util-theme';
import { API_CARD_TOKEN, CardResolution } from './card-resolution';
import { DemoBar } from './demo-bar';

/** Opens the Google Wallet save link (a full page navigation). */
export const OPEN_GOOGLE_WALLET = new InjectionToken<(url: string) => void>(
  'OPEN_GOOGLE_WALLET',
  {
    factory: () => {
      const document = inject(DOCUMENT);
      return (url) => document.location.assign(url);
    },
  },
);

/** Google Wallet does not exist on iOS. */
const IOS_USER_AGENT = /iPhone|iPad|iPod/;

const GOOGLE_WALLET_ERROR =
  "Impossible d'ajouter la carte à Google Wallet pour le moment";

/** Victory starts once the last stamp has landed (stampAdded lasts 0.6 s). */
const COMPLETE_DELAY_MS = 600;

/** A non-negative integer from the query string, `undefined` otherwise. */
function toStampCount(value: string | number | undefined): number | undefined {
  const count =
    typeof value === 'string' && value !== '' ? Number(value) : value;
  return typeof count === 'number' && Number.isInteger(count) && count >= 0
    ? count
    : undefined;
}

/** `/card/:token` — server-rendered, one per customer. `?demo` adds demo controls. */
@Component({
  selector: 'lc-card-page',
  imports: [DemoBar, GoogleWalletButton, RiveCard, RouterLink],
  template: `
    @if (theme(); as theme) {
      <main class="page" [style]="cssVars()">
        <h1 class="visually-hidden">Ma carte fidélité {{ theme.name }}</h1>
        @if (addedMessage(); as message) {
          <p class="page__added" role="status">{{ message }}</p>
        }
        <lc-rive-card
          [theme]="theme"
          [stamps]="stamps()"
          [style]="style()"
          [animation]="animation()"
        />
        @if (showGoogleWallet()) {
          <lc-google-wallet-button
            [busy]="walletBusy()"
            [error]="walletError()"
            (add)="addToGoogleWallet()"
          />
        }
        @if (isDemo()) {
          <lc-demo-bar
            [style]="style()"
            [canAddStamp]="stamps() < theme.stampsRequired"
            (newCard)="newCard()"
            (addStamp)="addStamp()"
            (toggleStyle)="toggleStyle()"
            (nextMerchant)="nextMerchant()"
          />
        }
        <p class="visually-hidden" aria-live="polite">{{ announcement() }}</p>
        <footer class="page__footer">
          <a routerLink="/mentions-legales">Mentions légales</a>
        </footer>
      </main>
    } @else if (card()?.status === 'unavailable') {
      <main class="page page--neutral">
        <h1>Carte momentanément indisponible</h1>
        <p role="alert">
          Service momentanément indisponible, réessayez dans un instant.
        </p>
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
  readonly card = input<CardResolution | null>(null);
  /** `?demo` query parameter: present (any value) turns the demo bar on. */
  readonly demo = input<string | undefined>(undefined);
  /** `?added=N` after a stamp QR code was redeemed on `/scan/:code`. */
  readonly added = input<number | undefined, string | number | undefined>(
    undefined,
    { transform: toStampCount },
  );

  private readonly found = computed(() => {
    const resolution = this.card();
    return resolution?.status === 'found' ? resolution : null;
  });

  /** Local, demo-only state: starts from the card and is never persisted. */
  protected readonly theme = linkedSignal(
    () => this.found()?.card.theme ?? null,
  );
  protected readonly stamps = linkedSignal(
    () => this.found()?.card.stamps ?? 0,
  );
  protected readonly style = linkedSignal<CardStyle>(
    () => this.theme()?.cardStyle ?? 'premium',
  );
  protected readonly animation = signal<CardAnimationRequest | null>(null);
  protected readonly announcement = signal('');

  protected readonly addedMessage = computed(() => {
    const added = this.added();
    if (added === undefined) {
      return null;
    }
    if (added === 0) {
      return 'Carte complète';
    }
    return `+${added} ${added > 1 ? 'coches' : 'coche'}`;
  });

  protected readonly isDemo = computed(() => this.demo() !== undefined);
  protected readonly cssVars = computed(() => {
    const theme = this.theme();
    return theme ? merchantThemeCssVars(theme) : null;
  });

  /** Set in the browser only, after hydration: never in the server HTML. */
  private readonly walletSupported = signal(false);
  protected readonly showGoogleWallet = computed(() => {
    const token = this.found()?.card.token;
    return (
      this.walletSupported() &&
      token !== undefined &&
      API_CARD_TOKEN.test(token)
    );
  });
  protected readonly walletBusy = signal(false);
  protected readonly walletError = signal<string | null>(null);

  private readonly api = inject(Api);
  private readonly openGoogleWallet = inject(OPEN_GOOGLE_WALLET);
  private readonly document = inject(DOCUMENT);

  private completeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.completeTimer));
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    afterNextRender(() => {
      if (!browser) {
        return;
      }
      const userAgent = this.document.defaultView?.navigator.userAgent ?? '';
      this.walletSupported.set(!IOS_USER_AGENT.test(userAgent));
    });
  }

  protected async addToGoogleWallet(): Promise<void> {
    const token = this.found()?.card.token;
    if (!token || this.walletBusy()) {
      return;
    }
    this.walletBusy.set(true);
    this.walletError.set(null);
    try {
      const { saveUrl } = await this.api.invoke(createGoogleWalletSaveLink, {
        token,
      });
      this.openGoogleWallet(saveUrl);
    } catch {
      this.walletError.set(GOOGLE_WALLET_ERROR);
    } finally {
      this.walletBusy.set(false);
    }
  }

  protected newCard(): void {
    this.restart();
  }

  protected addStamp(): void {
    const theme = this.theme();
    const stamps = this.stamps();
    if (!theme || stamps >= theme.stampsRequired) {
      return;
    }
    const next = stamps + 1;
    this.stamps.set(next);
    this.play('stampAdded');
    if (next === theme.stampsRequired) {
      this.announcement.set('Carte complète');
      this.completeTimer = setTimeout(
        () => this.play('complete'),
        COMPLETE_DELAY_MS,
      );
    } else {
      this.announce(next, theme.stampsRequired);
    }
  }

  protected toggleStyle(): void {
    this.style.update((style) =>
      style === 'premium' ? 'artisanale' : 'premium',
    );
  }

  /** Cycles through the active merchants (fetched with `?demo`). */
  protected nextMerchant(): void {
    const themes = this.found()?.demoThemes ?? [];
    if (themes.length === 0) {
      return;
    }
    const current = themes.findIndex((t) => t.id === this.theme()?.id);
    this.theme.set(themes[(current + 1) % themes.length]);
    this.restart();
  }

  private restart(): void {
    const theme = this.theme();
    if (!theme) {
      return;
    }
    clearTimeout(this.completeTimer);
    this.stamps.set(0);
    this.play('create');
    this.announce(0, theme.stampsRequired);
  }

  private play(kind: CardAnimation): void {
    this.animation.update((previous) => ({
      kind,
      id: (previous?.id ?? 0) + 1,
    }));
  }

  private announce(stamps: number, required: number): void {
    this.announcement.set(
      `${stamps} ${stamps > 1 ? 'tampons' : 'tampon'} sur ${required}`,
    );
  }
}

import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Subscription } from 'rxjs';
import { MerchantsService } from '../merchants/merchants.service';
import { CardRecord, CardsRepository } from '../stamps/cards.repository';
import { DEMO_MERCHANT_ID } from '../stamps/demo-merchant';
import { StampsService } from '../stamps/stamps.service';
import { GoogleWalletClient, GoogleWalletError } from './google-wallet.client';
import {
  buildLoyaltyClass,
  buildLoyaltyObject,
  objectId,
} from './google-wallet-payloads';
import { buildSaveUrl } from './save-link';
import { WALLET_CONFIG, type WalletConfig } from './wallet-config';

/**
 * Google Wallet cards for the customer cards: save link, update on every credit,
 * refresh at startup (the public URL of the images changes with the tunnel).
 * Google is never on the path of a stamp redeem.
 */
@Injectable()
export class GoogleWalletService
  implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(GoogleWalletService.name);
  private subscription?: Subscription;

  constructor(
    @Inject(WALLET_CONFIG) private readonly config: WalletConfig | null,
    private readonly client: GoogleWalletClient,
    private readonly merchants: MerchantsService,
    private readonly cards: CardsRepository,
    private readonly stamps: StampsService,
  ) {}

  onModuleInit(): void {
    if (!this.config) {
      return;
    }
    this.subscription = this.stamps.credited$.subscribe((card) => {
      if (card.googleWallet) {
        // Deferred and never awaited: the redeem answers whatever Google does.
        Promise.resolve()
          .then(() => this.syncCard(card))
          .catch((error: unknown) => this.logFailure('card update', error));
      }
    });
  }

  /** Startup refresh in the background: the API starts even when Google is unreachable. */
  onApplicationBootstrap(): void {
    void this.refreshAll();
  }

  onModuleDestroy(): void {
    this.subscription?.unsubscribe();
  }

  /** Creates (or reuses) the Google card and returns its "Add to Google Wallet" link. */
  async createSaveLink(token: string): Promise<string> {
    const config = this.config;
    if (!config) {
      throw new ServiceUnavailableException('Google Wallet is not configured');
    }
    const card = this.cards.find(token);
    if (!card) {
      throw new NotFoundException('Card not found');
    }
    const merchant = this.merchants.getActive(card.merchantId);
    try {
      await this.client.upsertClass(buildLoyaltyClass(config, merchant));
      await this.client.upsertObject(
        buildLoyaltyObject(config, merchant, card),
      );
    } catch (error) {
      if (error instanceof GoogleWalletError) {
        this.logFailure('card creation', error);
        throw new BadGatewayException('Google Wallet request failed');
      }
      throw error;
    }
    this.cards.markGoogleWallet(token);
    // A credit during the calls above was not synced yet (card not marked).
    const latest = this.cards.find(token);
    if (latest && latest.stamps !== card.stamps) {
      this.syncCard(latest).catch((error: unknown) =>
        this.logFailure('card update', error),
      );
    }
    return buildSaveUrl(config, objectId(config, token));
  }

  /** Pushes the stamps of a card to its Google card. */
  async syncCard(card: CardRecord): Promise<void> {
    const config = this.config;
    if (!config) {
      return;
    }
    const merchant = this.merchants.getActive(card.merchantId);
    await this.client.patchObject(
      objectId(config, card.token),
      buildLoyaltyObject(config, merchant, card),
    );
  }

  /** Updates the class and every Google card, one after the other. Never rejects. */
  async refreshAll(): Promise<void> {
    const config = this.config;
    if (!config) {
      return;
    }
    try {
      await this.client.upsertClass(
        buildLoyaltyClass(config, this.merchants.getActive(DEMO_MERCHANT_ID)),
      );
    } catch (error) {
      this.logFailure('startup class update', error);
      return;
    }
    for (const card of this.cards.findWithGoogleWallet()) {
      try {
        await this.client.upsertObject(
          buildLoyaltyObject(
            config,
            this.merchants.getActive(card.merchantId),
            card,
          ),
        );
      } catch (error) {
        this.logFailure('startup card update', error);
      }
    }
  }

  private logFailure(what: string, error: unknown): void {
    const reason = error instanceof Error ? error.message : 'unknown error';
    this.logger.warn(`Google Wallet ${what} failed: ${reason}`);
  }
}

import { Logger, Module } from '@nestjs/common';
import { MerchantsModule } from '../merchants/merchants.module';
import { StampsModule } from '../stamps/stamps.module';
import {
  GoogleWalletClient,
  HttpGoogleWalletClient,
} from './google-wallet.client';
import { GoogleWalletController } from './google-wallet.controller';
import { GoogleWalletService } from './google-wallet.service';
import { StampImagesController } from './stamp-images.controller';
import {
  WALLET_CONFIG,
  type WalletConfig,
  readWalletConfig,
} from './wallet-config';

function walletConfigFromEnv(): WalletConfig | null {
  const logger = new Logger('WalletModule');
  try {
    const config = readWalletConfig(process.env);
    if (!config) {
      logger.log(
        'Google Wallet désactivé (GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_CREDENTIALS_FILE ou PUBLIC_API_URL manquant)',
      );
    }
    return config;
  } catch (error) {
    // The message never carries the key; the rest of the API keeps working.
    logger.error(
      `Google Wallet désactivé : ${error instanceof Error ? error.message : 'configuration invalide'}`,
    );
    return null;
  }
}

/** Google Wallet passes for the customer cards. */
@Module({
  imports: [MerchantsModule, StampsModule],
  controllers: [StampImagesController, GoogleWalletController],
  providers: [
    { provide: WALLET_CONFIG, useFactory: walletConfigFromEnv },
    { provide: GoogleWalletClient, useClass: HttpGoogleWalletClient },
    GoogleWalletService,
  ],
})
export class WalletModule {}

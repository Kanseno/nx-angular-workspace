import { generateKeyPairSync } from 'node:crypto';
import { DEFAULT_COLORS } from '../merchants/merchant-defaults';
import type { MerchantRecord } from '../merchants/merchant.model';
import type { WalletConfig } from './wallet-config';

/** A throwaway RSA key pair, generated at run time (never a committed key). */
export function testKeyPair(): { publicKey: string; privateKey: string } {
  return generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

export function testWalletConfig(privateKey: string): WalletConfig {
  return {
    issuerId: '3388000000000000000',
    clientEmail: 'wallet@test-project.iam.gserviceaccount.com',
    privateKey,
    publicApiUrl: 'https://demo.trycloudflare.com',
    webUrl: 'http://localhost:4300',
  };
}

export const TEST_MERCHANT: MerchantRecord = {
  id: 'fournil',
  name: 'Le Fournil d’Élise',
  template: 'artisanale',
  active: true,
  logoFile: 'fournil-abc.png',
  rewardName: 'Une viennoiserie offerte',
  stampsRequired: 10,
  colors: DEFAULT_COLORS,
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
};

import { sign } from 'node:crypto';
import type { WalletConfig } from './wallet-config';

export const SAVE_URL_PREFIX = 'https://pay.google.com/gp/v/save/';

function base64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/**
 * "Add to Google Wallet" link: a JWT signed (RS256) by the service account, referring
 * to a loyalty object already created through the REST API (short token).
 */
export function buildSaveUrl(
  config: WalletConfig,
  objectId: string,
  now: Date = new Date(),
): string {
  const header = base64url({ alg: 'RS256', typ: 'JWT' });
  const claims = base64url({
    iss: config.clientEmail,
    aud: 'google',
    typ: 'savetowallet',
    iat: Math.floor(now.getTime() / 1000),
    origins: [],
    payload: { loyaltyObjects: [{ id: objectId }] },
  });
  const signature = sign(
    'RSA-SHA256',
    Buffer.from(`${header}.${claims}`),
    config.privateKey,
  ).toString('base64url');
  return `${SAVE_URL_PREFIX}${header}.${claims}.${signature}`;
}

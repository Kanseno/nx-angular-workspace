import { readFileSync } from 'node:fs';

/** Google Wallet settings, read from the environment. */
export interface WalletConfig {
  issuerId: string;
  clientEmail: string;
  /** PEM. Never logged nor returned. */
  privateKey: string;
  /** Public HTTPS address of the API, without `/api` nor trailing slash. */
  publicApiUrl: string;
  /** Address of the card web site, without trailing slash. */
  webUrl: string;
}

/** `WalletConfig | null` (null: the Google Wallet feature is disabled). */
export const WALLET_CONFIG = Symbol('WALLET_CONFIG');

export const DEFAULT_WEB_URL = 'http://localhost:4300';

/**
 * `null` when one of `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_CREDENTIALS_FILE` or
 * `PUBLIC_API_URL` is missing. Throws, without the file path nor its content, when the
 * service account file is unreadable or incomplete.
 */
export function readWalletConfig(
  env: NodeJS.ProcessEnv,
  readFile: (path: string) => string = (path) => readFileSync(path, 'utf8'),
): WalletConfig | null {
  const issuerId = env['GOOGLE_WALLET_ISSUER_ID']?.trim();
  const credentialsFile = env['GOOGLE_WALLET_CREDENTIALS_FILE']?.trim();
  const publicApiUrl = env['PUBLIC_API_URL']?.trim();
  if (!issuerId || !credentialsFile || !publicApiUrl) {
    return null;
  }
  const { clientEmail, privateKey } = readServiceAccount(
    credentialsFile,
    readFile,
  );
  return {
    issuerId,
    clientEmail,
    privateKey,
    publicApiUrl: withoutTrailingSlash(publicApiUrl),
    webUrl: withoutTrailingSlash(env['WEB_URL']?.trim() || DEFAULT_WEB_URL),
  };
}

function readServiceAccount(
  path: string,
  readFile: (path: string) => string,
): { clientEmail: string; privateKey: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFile(path));
  } catch {
    // The original error may quote the file: never rethrow it.
    throw new Error(
      'Google Wallet: the service account file (GOOGLE_WALLET_CREDENTIALS_FILE) is unreadable or not JSON',
    );
  }
  const account = (parsed ?? {}) as Record<string, unknown>;
  const clientEmail = account['client_email'];
  const privateKey = account['private_key'];
  if (typeof clientEmail !== 'string' || typeof privateKey !== 'string') {
    throw new Error(
      'Google Wallet: the service account file has no client_email or private_key',
    );
  }
  return { clientEmail, privateKey };
}

function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

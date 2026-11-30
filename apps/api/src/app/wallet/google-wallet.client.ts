import { Inject, Injectable } from '@nestjs/common';
import { JWT } from 'google-auth-library';
import type { WalletResource } from './google-wallet-payloads';
import { WALLET_CONFIG, type WalletConfig } from './wallet-config';

export const GOOGLE_WALLET_API =
  'https://walletobjects.googleapis.com/walletobjects/v1';

const SCOPE = 'https://www.googleapis.com/auth/wallet_object.issuer';

/** 10 s: a stalled Google never holds a request (or the startup sync) forever. */
const REQUEST_TIMEOUT_MS = 10_000;

/** A non-2xx answer. The message never carries the request body nor the token. */
export class GoogleWalletError extends Error {
  constructor(
    readonly status: number,
    operation: string,
  ) {
    super(`Google Wallet API answered ${status} to ${operation}`);
    this.name = 'GoogleWalletError';
  }
}

/** The Google Wallet REST API, reduced to what the loyalty cards need. */
export abstract class GoogleWalletClient {
  /** Creates the loyalty class, or updates it when it exists. */
  abstract upsertClass(body: WalletResource): Promise<void>;
  /** Creates the loyalty object, or updates it when it exists. */
  abstract upsertObject(body: WalletResource): Promise<void>;
  abstract patchObject(id: string, body: WalletResource): Promise<void>;
}

type Resource = 'loyaltyClass' | 'loyaltyObject';

/** `fetch` on the REST API, authenticated by the service account (OAuth 2). */
@Injectable()
export class HttpGoogleWalletClient extends GoogleWalletClient {
  private jwt?: JWT;

  constructor(
    @Inject(WALLET_CONFIG) private readonly config: WalletConfig | null,
  ) {
    super();
  }

  upsertClass(body: WalletResource): Promise<void> {
    return this.upsert('loyaltyClass', body);
  }

  upsertObject(body: WalletResource): Promise<void> {
    return this.upsert('loyaltyObject', body);
  }

  async patchObject(id: string, body: WalletResource): Promise<void> {
    const response = await this.send(
      'PATCH',
      `loyaltyObject/${encodeURIComponent(id)}`,
      body,
    );
    assertOk(response, 'PATCH loyaltyObject');
  }

  /** `POST`, then `PATCH` when the resource already exists (409). */
  private async upsert(
    resource: Resource,
    body: WalletResource,
  ): Promise<void> {
    const created = await this.send('POST', resource, body);
    if (created.status !== 409) {
      assertOk(created, `POST ${resource}`);
      return;
    }
    const patched = await this.send(
      'PATCH',
      `${resource}/${encodeURIComponent(body.id)}`,
      body,
    );
    assertOk(patched, `PATCH ${resource}`);
  }

  private async send(
    method: 'POST' | 'PATCH',
    path: string,
    body: WalletResource,
  ): Promise<Response> {
    const response = await fetch(`${GOOGLE_WALLET_API}/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    // Free the connection: the answer body is not needed.
    await response.body?.cancel();
    return response;
  }

  protected async accessToken(): Promise<string> {
    if (!this.config) {
      throw new Error('Google Wallet is not configured');
    }
    this.jwt ??= new JWT({
      email: this.config.clientEmail,
      key: this.config.privateKey,
      scopes: [SCOPE],
    });
    const { token } = await this.jwt.getAccessToken();
    if (!token) {
      throw new Error('Google Wallet: no access token');
    }
    return token;
  }
}

function assertOk(response: Response, operation: string): void {
  if (!response.ok) {
    throw new GoogleWalletError(response.status, operation);
  }
}

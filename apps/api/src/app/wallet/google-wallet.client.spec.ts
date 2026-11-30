import {
  GOOGLE_WALLET_API,
  GoogleWalletError,
  HttpGoogleWalletClient,
} from './google-wallet.client';
import { testWalletConfig } from './wallet-testing';

class TestClient extends HttpGoogleWalletClient {
  protected override accessToken(): Promise<string> {
    return Promise.resolve('access-token');
  }
}

describe('HttpGoogleWalletClient', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const client = new TestClient(testWalletConfig('unused'));
  const body = { id: '3388.card', state: 'ACTIVE' };

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  function calls(): [string, string | undefined][] {
    return fetchMock.mock.calls.map(([url, init]) => [
      String(url),
      init?.method,
    ]);
  }

  it('crée la carte par POST', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 200 }));

    await client.upsertObject(body);

    expect(calls()).toEqual([[`${GOOGLE_WALLET_API}/loyaltyObject`, 'POST']]);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe(JSON.stringify(body));
    expect(new Headers(init?.headers).get('authorization')).toBe(
      'Bearer access-token',
    );
  });

  it('POST → 409 → PATCH sur /loyaltyObject/{id}', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 409 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    await client.upsertObject(body);

    expect(calls()).toEqual([
      [`${GOOGLE_WALLET_API}/loyaltyObject`, 'POST'],
      [`${GOOGLE_WALLET_API}/loyaltyObject/3388.card`, 'PATCH'],
    ]);
  });

  it('POST → 409 → PATCH sur /loyaltyClass/{id} pour le modèle', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 409 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    await client.upsertClass({ id: '3388.fournil' });

    expect(calls()[1]).toEqual([
      `${GOOGLE_WALLET_API}/loyaltyClass/3388.fournil`,
      'PATCH',
    ]);
  });

  it('lève GoogleWalletError sans corps ni jeton dans le message', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('{"error":"secret details"}', { status: 400 }),
    );

    const error = await client
      .patchObject('3388.card', body)
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(GoogleWalletError);
    expect((error as GoogleWalletError).status).toBe(400);
    expect(String(error)).not.toContain('access-token');
    expect(String(error)).not.toContain('ACTIVE');
    expect(String(error)).not.toContain('secret');
  });
});

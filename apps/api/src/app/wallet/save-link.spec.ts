import { verify } from 'node:crypto';
import { SAVE_URL_PREFIX, buildSaveUrl } from './save-link';
import { testKeyPair, testWalletConfig } from './wallet-testing';

describe('buildSaveUrl', () => {
  const { publicKey, privateKey } = testKeyPair();
  const config = testWalletConfig(privateKey);
  const now = new Date('2026-11-30T12:00:00.000Z');

  it('signe un JWT savetowallet vérifiable avec la clé publique', () => {
    const url = buildSaveUrl(config, '3388000000000000000.card', now);

    expect(url.startsWith(SAVE_URL_PREFIX)).toBe(true);
    const [header, claims, signature] = url
      .slice(SAVE_URL_PREFIX.length)
      .split('.');
    const decode = (part: string): unknown =>
      JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

    expect(decode(header)).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(decode(claims)).toEqual({
      iss: config.clientEmail,
      aud: 'google',
      typ: 'savetowallet',
      iat: now.getTime() / 1000,
      origins: [],
      payload: { loyaltyObjects: [{ id: '3388000000000000000.card' }] },
    });
    expect(
      verify(
        'RSA-SHA256',
        Buffer.from(`${header}.${claims}`),
        publicKey,
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true);
  });
});

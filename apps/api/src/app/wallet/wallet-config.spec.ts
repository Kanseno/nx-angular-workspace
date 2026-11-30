import { readWalletConfig } from './wallet-config';

const ACCOUNT = JSON.stringify({
  client_email: 'wallet@test.iam.gserviceaccount.com',
  private_key: 'fake-pem-SECRET',
});

const ENV = {
  GOOGLE_WALLET_ISSUER_ID: '3388000000000000000',
  GOOGLE_WALLET_CREDENTIALS_FILE: '/secrets/sa.json',
  PUBLIC_API_URL: 'https://demo.trycloudflare.com/',
};

describe('readWalletConfig', () => {
  it.each([
    'GOOGLE_WALLET_ISSUER_ID',
    'GOOGLE_WALLET_CREDENTIALS_FILE',
    'PUBLIC_API_URL',
  ])('renvoie null sans %s', (name) => {
    const readFile = vi.fn(() => ACCOUNT);

    expect(readWalletConfig({ ...ENV, [name]: '' }, readFile)).toBeNull();
    expect(readFile).not.toHaveBeenCalled();
  });

  it('lit le compte de service et retire les barres finales', () => {
    const config = readWalletConfig(
      { ...ENV, WEB_URL: 'http://10.0.2.2:4300/' },
      (path) => {
        expect(path).toBe('/secrets/sa.json');
        return ACCOUNT;
      },
    );

    expect(config).toEqual({
      issuerId: '3388000000000000000',
      clientEmail: 'wallet@test.iam.gserviceaccount.com',
      privateKey: 'fake-pem-SECRET',
      publicApiUrl: 'https://demo.trycloudflare.com',
      webUrl: 'http://10.0.2.2:4300',
    });
  });

  it('utilise http://localhost:4300 par défaut pour WEB_URL', () => {
    expect(readWalletConfig(ENV, () => ACCOUNT)?.webUrl).toBe(
      'http://localhost:4300',
    );
  });

  it('lève une erreur sans contenu de clé si private_key manque', () => {
    const content = JSON.stringify({
      client_email: 'SECRET-EMAIL',
      other: 'SECRET',
    });

    expect(() => readWalletConfig(ENV, () => content)).toThrow(/private_key/);
    try {
      readWalletConfig(ENV, () => content);
    } catch (error) {
      expect(String(error)).not.toContain('SECRET');
      expect(String(error)).not.toContain('/secrets/sa.json');
    }
  });

  it('lève une erreur sans contenu ni chemin si le fichier est illisible', () => {
    const broken = '{"private_key": "SECRET-KEY"';

    try {
      readWalletConfig(ENV, () => broken);
      expect.unreachable();
    } catch (error) {
      expect(String(error)).not.toContain('SECRET');
      expect(String(error)).not.toContain('/secrets/sa.json');
    }
  });
});

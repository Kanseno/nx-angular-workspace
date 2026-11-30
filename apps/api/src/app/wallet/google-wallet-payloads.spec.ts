import type { CardRecord } from '../stamps/cards.repository';
import {
  buildLoyaltyClass,
  buildLoyaltyObject,
  classId,
  objectId,
  stampImageUrl,
} from './google-wallet-payloads';
import { stampImageVersion } from './stamp-image';
import { TEST_MERCHANT, testWalletConfig } from './wallet-testing';

const config = testWalletConfig('unused');
const TOKEN = '11111111-1111-4111-8111-111111111111';
const CARD: CardRecord = {
  token: TOKEN,
  merchantId: 'fournil',
  stamps: 7,
  googleWallet: true,
};

describe('Google Wallet payloads', () => {
  it('construit les identifiants Google', () => {
    expect(classId(config, 'fournil')).toBe('3388000000000000000.fournil');
    expect(objectId(config, TOKEN)).toBe(`3388000000000000000.${TOKEN}`);
  });

  it("construit l'URL versionnée de l'image", () => {
    expect(stampImageUrl(config, TEST_MERCHANT, 7)).toBe(
      `https://demo.trycloudflare.com/api/wallet/images/fournil/7.png?v=${stampImageVersion(TEST_MERCHANT)}`,
    );
  });

  it('construit le modèle de carte du restaurant', () => {
    expect(buildLoyaltyClass(config, TEST_MERCHANT)).toEqual({
      id: '3388000000000000000.fournil',
      issuerName: 'Le Fournil d’Élise',
      programName: 'Carte fidélité',
      programLogo: {
        sourceUri: {
          uri: 'https://demo.trycloudflare.com/api/merchant-logos/fournil-abc.png',
        },
        contentDescription: {
          defaultValue: { language: 'fr', value: 'Logo Le Fournil d’Élise' },
        },
      },
      hexBackgroundColor: TEST_MERCHANT.colors.background,
      reviewStatus: 'UNDER_REVIEW',
    });
  });

  it('construit la carte client 7 / 10', () => {
    expect(buildLoyaltyObject(config, TEST_MERCHANT, CARD)).toEqual({
      id: `3388000000000000000.${TOKEN}`,
      classId: '3388000000000000000.fournil',
      state: 'ACTIVE',
      loyaltyPoints: { label: 'Coches', balance: { string: '7 / 10' } },
      heroImage: {
        sourceUri: { uri: stampImageUrl(config, TEST_MERCHANT, 7) },
        contentDescription: {
          defaultValue: { language: 'fr', value: '7 coches sur 10' },
        },
      },
      textModulesData: [
        {
          id: 'reward',
          header: 'Récompense',
          body: '10 coches = Une viennoiserie offerte',
        },
      ],
      linksModuleData: {
        uris: [
          {
            id: 'card',
            uri: `http://localhost:4300/card/${TOKEN}`,
            description: 'Voir ma carte',
          },
        ],
      },
    });
  });

  it("ne contient aucune notion d'argent", () => {
    const json = JSON.stringify([
      buildLoyaltyClass(config, TEST_MERCHANT),
      buildLoyaltyObject(config, TEST_MERCHANT, CARD),
    ]);

    expect(json).not.toContain('money');
    expect(json).not.toContain('€');
    expect(json).not.toContain('barcode');
  });
});

import { DEFAULT_STAMPS_REQUIRED, MerchantTheme } from './merchant-theme';

/**
 * Mock merchants used until the API exists (see issue #6).
 * Logos are served by the app from `public/merchants/`.
 */
export type MockMerchantId = 'fournil' | 'lumiere';

export const MOCK_MERCHANT_THEMES: Readonly<
  Record<MockMerchantId, MerchantTheme>
> = {
  fournil: {
    id: 'fournil',
    name: 'Le Fournil d’Élise',
    logo: { src: '/merchants/fournil.svg', width: 64, height: 64 },
    rewardName: 'Une viennoiserie offerte',
    stampsRequired: DEFAULT_STAMPS_REQUIRED,
    colors: {
      background: '#f6ede1',
      surface: '#fffaf3',
      onSurface: '#3b2414',
      primary: '#9a3f12',
      onPrimary: '#ffffff',
      stampEmpty: '#8a7563',
    },
  },
  lumiere: {
    id: 'lumiere',
    name: 'Café Lumière',
    logo: { src: '/merchants/lumiere.svg', width: 64, height: 64 },
    rewardName: 'Un café filtre offert',
    stampsRequired: 8,
    colors: {
      background: '#0d1b28',
      surface: '#16293b',
      onSurface: '#f2f5f8',
      primary: '#f2b84b',
      onPrimary: '#1b1307',
      stampEmpty: '#8aa0b5',
    },
  },
};

import { DEFAULT_STAMPS_REQUIRED, MerchantTheme } from './merchant-theme';

/**
 * Test fixtures only (`@nx-angular-workspace/loyalty-card-util-theme/testing`):
 * real merchants come from the API. Logos are served by the app from `public/merchants/`.
 */
export type MockMerchantId = 'fournil' | 'lumiere' | 'pizzapero';

export const MOCK_MERCHANT_THEMES: Readonly<
  Record<MockMerchantId, MerchantTheme>
> = {
  fournil: {
    id: 'fournil',
    name: 'Le Fournil d’Élise',
    logo: {
      src: '/merchants/fournil.svg',
      raster: '/merchants/fournil.png',
      width: 64,
      height: 64,
    },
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
    cardStyle: 'artisanale',
  },
  lumiere: {
    id: 'lumiere',
    name: 'Café Lumière',
    logo: {
      src: '/merchants/lumiere.svg',
      raster: '/merchants/lumiere.png',
      width: 64,
      height: 64,
    },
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
    cardStyle: 'premium',
  },
  pizzapero: {
    id: 'pizzapero',
    name: 'Pizzapéro',
    logo: {
      src: '/merchants/pizzapero.svg',
      raster: '/merchants/pizzapero.png',
      width: 64,
      height: 64,
    },
    rewardName: 'Une pizza offerte',
    stampsRequired: DEFAULT_STAMPS_REQUIRED,
    colors: {
      background: '#F1E9D8',
      surface: '#FFF8EE',
      onSurface: '#1F3D12',
      primary: '#C8161D',
      onPrimary: '#FFFFFF',
      stampEmpty: '#6B7F5A',
    },
    cardStyle: 'artisanale',
  },
};

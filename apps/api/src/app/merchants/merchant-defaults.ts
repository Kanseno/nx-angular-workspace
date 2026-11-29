import type { CardTemplate, MerchantColors } from './merchant.model';

export const DEFAULT_REWARD_NAME = 'Une récompense offerte';
export const DEFAULT_STAMPS_REQUIRED = 10;

/** Palette of « Le Fournil d’Élise », WCAG AA on the card. */
export const DEFAULT_COLORS: MerchantColors = {
  background: '#f6ede1',
  surface: '#fffaf3',
  onSurface: '#3b2414',
  primary: '#9a3f12',
  onPrimary: '#ffffff',
  stampEmpty: '#8a7563',
};

export interface SeedMerchant {
  id: string;
  name: string;
  template: CardTemplate;
  rewardName: string;
  stampsRequired: number;
  colors: MerchantColors;
  /** PNG in the seed logos directory, copied into the logos directory. */
  seedLogo: string;
}

/** Merchants inserted when the table is empty: the former front-end mocks. */
export const SEED_MERCHANTS: readonly SeedMerchant[] = [
  {
    id: 'fournil',
    name: 'Le Fournil d’Élise',
    template: 'artisanale',
    rewardName: 'Une viennoiserie offerte',
    stampsRequired: DEFAULT_STAMPS_REQUIRED,
    colors: DEFAULT_COLORS,
    seedLogo: 'fournil.png',
  },
  {
    id: 'lumiere',
    name: 'Café Lumière',
    template: 'premium',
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
    seedLogo: 'lumiere.png',
  },
  {
    id: 'pizzapero',
    name: 'Pizzapéro',
    template: 'artisanale',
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
    seedLogo: 'pizzapero.png',
  },
];

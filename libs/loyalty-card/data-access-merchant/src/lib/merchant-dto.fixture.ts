import type { MerchantDto } from '@nx-angular-workspace/api-client-ts';

/** Test fixture: an active merchant with a logo, as the API returns it. */
export const FOURNIL_DTO: MerchantDto = {
  id: 'fournil',
  name: 'Le Fournil d’Élise',
  template: 'artisanale',
  active: true,
  logoUrl: '/api/merchant-logos/fournil-3f2a9c.png',
  rewardName: 'Une viennoiserie offerte',
  stampsRequired: 10,
  colors: {
    background: '#f6ede1',
    surface: '#fffaf3',
    onSurface: '#3b2414',
    primary: '#9a3f12',
    onPrimary: '#ffffff',
    stampEmpty: '#8a7563',
  },
  createdAt: '2026-11-29T10:00:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
};

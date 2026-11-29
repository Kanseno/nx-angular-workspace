import { DEFAULT_MERCHANT_LOGO } from '@nx-angular-workspace/loyalty-card-util-theme';
import { FOURNIL_DTO } from './merchant-dto.fixture';
import { toMerchantTheme } from './merchant-theme.mapper';

describe('toMerchantTheme', () => {
  it('maps the API merchant to the card theme', () => {
    expect(toMerchantTheme(FOURNIL_DTO)).toEqual({
      id: 'fournil',
      name: 'Le Fournil d’Élise',
      logo: {
        src: '/api/merchant-logos/fournil-3f2a9c.png',
        raster: '/api/merchant-logos/fournil-3f2a9c.png',
        width: 64,
        height: 64,
      },
      rewardName: 'Une viennoiserie offerte',
      stampsRequired: 10,
      colors: FOURNIL_DTO.colors,
      cardStyle: 'artisanale',
    });
  });

  it('falls back to the default logo', () => {
    expect(toMerchantTheme({ ...FOURNIL_DTO, logoUrl: null }).logo).toBe(
      DEFAULT_MERCHANT_LOGO,
    );
  });
});

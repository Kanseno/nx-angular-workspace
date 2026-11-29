import { contrastRatio } from './contrast';
import {
  DEFAULT_MERCHANT_LOGO,
  DEFAULT_STAMPS_REQUIRED,
  MerchantTheme,
  merchantThemeCssVars,
} from './merchant-theme';
import { MOCK_MERCHANT_THEMES } from './mock-merchant-themes';

const theme: MerchantTheme = {
  id: 'test',
  name: 'Test',
  logo: { src: '/logo.svg', raster: '/logo.png', width: 64, height: 64 },
  rewardName: 'Un café offert',
  stampsRequired: DEFAULT_STAMPS_REQUIRED,
  colors: {
    background: '#ffffff',
    surface: '#f0f0f0',
    onSurface: '#111111',
    primary: '#004488',
    onPrimary: '#ffffff',
    stampEmpty: '#767676',
  },
  cardStyle: 'premium',
};

describe('DEFAULT_STAMPS_REQUIRED', () => {
  it('is 10', () => {
    expect(DEFAULT_STAMPS_REQUIRED).toBe(10);
  });
});

describe('DEFAULT_MERCHANT_LOGO', () => {
  it('is the neutral SVG, without a raster for Rive', () => {
    expect(DEFAULT_MERCHANT_LOGO).toEqual({
      src: '/merchants/default.svg',
      raster: null,
      width: 64,
      height: 64,
    });
  });
});

describe('merchantThemeCssVars', () => {
  it('maps every theme color to a --lc-* custom property', () => {
    expect(merchantThemeCssVars(theme)).toEqual({
      '--lc-color-background': '#ffffff',
      '--lc-color-surface': '#f0f0f0',
      '--lc-color-on-surface': '#111111',
      '--lc-color-primary': '#004488',
      '--lc-color-on-primary': '#ffffff',
      '--lc-color-stamp-empty': '#767676',
    });
  });
});

describe('MOCK_MERCHANT_THEMES', () => {
  const themes = Object.values(MOCK_MERCHANT_THEMES);

  it('provides at least two distinct merchants', () => {
    expect(themes.length).toBeGreaterThanOrEqual(2);
    expect(new Set(themes.map((t) => t.colors.primary)).size).toBe(
      themes.length,
    );
    expect(new Set(themes.map((t) => t.logo.src)).size).toBe(themes.length);
  });

  describe.each(themes)('$name', (t) => {
    it('has a card style and a PNG logo for Rive', () => {
      expect(['premium', 'artisanale']).toContain(t.cardStyle);
      expect(t.logo.raster).toMatch(/\.png$/);
    });

    it('meets WCAG AA for text on the card surface (4.5:1)', () => {
      expect(
        contrastRatio(t.colors.onSurface, t.colors.surface),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it('meets WCAG AA for text on primary (4.5:1)', () => {
      expect(
        contrastRatio(t.colors.onPrimary, t.colors.primary),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it('meets WCAG AA for text on the page background (4.5:1)', () => {
      expect(
        contrastRatio(t.colors.onSurface, t.colors.background),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it('meets WCAG AA for stamps against the surface (3:1, non-text)', () => {
      expect(
        contrastRatio(t.colors.primary, t.colors.surface),
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(t.colors.stampEmpty, t.colors.surface),
      ).toBeGreaterThanOrEqual(3);
    });
  });
});

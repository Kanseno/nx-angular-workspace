import { MOCK_MERCHANT_THEMES } from '@nx-angular-workspace/loyalty-card-util-theme/testing';
import { hexToArgb, pointerToPercent, toRiveCardData } from './rive-card-data';

const pizzapero = MOCK_MERCHANT_THEMES.pizzapero;

describe('hexToArgb', () => {
  it('turns #rrggbb into an opaque ARGB integer', () => {
    expect(hexToArgb('#C8161D')).toBe(0xffc8161d);
    expect(hexToArgb('#ffffff')).toBe(0xffffffff);
  });

  it('accepts #rgb', () => {
    expect(hexToArgb('#fff')).toBe(0xffffffff);
  });

  it('throws on a non-hex color', () => {
    expect(() => hexToArgb('red')).toThrow(/hex/i);
  });
});

describe('toRiveCardData', () => {
  it('maps the merchant theme to the Rive view model values', () => {
    expect(toRiveCardData(pizzapero, 6, 'artisanale')).toEqual({
      name: 'Pizzapéro',
      reward: 'Une pizza offerte',
      stamps: 6,
      stampsRequired: 10,
      style: 'artisanale',
      colors: {
        surface: 0xfffff8ee,
        onSurface: 0xff1f3d12,
        primary: 0xffc8161d,
        onPrimary: 0xffffffff,
        stampEmpty: 0xff6b7f5a,
      },
      logoUrl: '/merchants/pizzapero.png',
    });
  });

  it('keeps the requested style', () => {
    expect(toRiveCardData(pizzapero, 6, 'premium').style).toBe('premium');
  });

  it.each([
    [12, 10],
    [-1, 0],
    [3.7, 3],
    [10, 10],
  ])('clamps and truncates %s stamps to %s', (stamps, expected) => {
    expect(toRiveCardData(pizzapero, stamps, 'premium').stamps).toBe(expected);
  });

  it('uses the merchant stamp count', () => {
    const lumiere = toRiveCardData(MOCK_MERCHANT_THEMES.lumiere, 9, 'premium');
    expect(lumiere.stampsRequired).toBe(8);
    expect(lumiere.stamps).toBe(8);
  });
});

describe('pointerToPercent', () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 };

  it('is 50/50 at the centre', () => {
    expect(pointerToPercent(200, 100, rect)).toEqual({ x: 50, y: 50 });
  });

  it('is 0/0 and 100/100 at the corners', () => {
    expect(pointerToPercent(100, 50, rect)).toEqual({ x: 0, y: 0 });
    expect(pointerToPercent(300, 150, rect)).toEqual({ x: 100, y: 100 });
  });

  it('clamps outside the frame', () => {
    expect(pointerToPercent(0, 400, rect)).toEqual({ x: 0, y: 100 });
    expect(pointerToPercent(900, -10, rect)).toEqual({ x: 100, y: 0 });
  });

  it('is neutral for an empty frame', () => {
    expect(
      pointerToPercent(10, 10, { left: 0, top: 0, width: 0, height: 0 }),
    ).toEqual({ x: 50, y: 50 });
  });
});

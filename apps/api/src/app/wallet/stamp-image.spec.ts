import { DEFAULT_COLORS } from '../merchants/merchant-defaults';
import type { MerchantRecord } from '../merchants/merchant.model';
import {
  STAMP_IMAGE_HEIGHT,
  STAMP_IMAGE_WIDTH,
  renderStampImage,
  stampImageSvg,
  stampImageVersion,
} from './stamp-image';

const COLORS = DEFAULT_COLORS;

interface Circle {
  cx: number;
  cy: number;
  r: number;
  fill: string;
}

function circles(svg: string): Circle[] {
  return [
    ...svg.matchAll(
      /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"\/>/g,
    ),
  ].map(([, cx, cy, r, fill]) => ({
    cx: Number(cx),
    cy: Number(cy),
    r: Number(r),
    fill,
  }));
}

describe('stampImageSvg', () => {
  it('remplit 3 coches sur 10 avec les couleurs du restaurant', () => {
    const svg = stampImageSvg(COLORS, 10, 3);
    const all = circles(svg);

    expect(all).toHaveLength(10);
    expect(all.filter((c) => c.fill === COLORS.primary)).toHaveLength(3);
    expect(all.filter((c) => c.fill === COLORS.stampEmpty)).toHaveLength(7);
    expect(svg).toContain(
      `<rect width="100%" height="100%" fill="${COLORS.background}"/>`,
    );
    expect(svg.match(/<polyline /g)).toHaveLength(3);
    expect(svg).toContain(`stroke="${COLORS.onPrimary}"`);
    expect(svg).not.toContain('<text');
  });

  it.each([1, 6, 8, 10, 12])(
    'garde les %i emplacements dans le cadre, sans chevauchement',
    (stampsRequired) => {
      const all = circles(stampImageSvg(COLORS, stampsRequired, 0));

      expect(all).toHaveLength(stampsRequired);
      for (const { cx, cy, r } of all) {
        expect(cx - r).toBeGreaterThanOrEqual(0);
        expect(cy - r).toBeGreaterThanOrEqual(0);
        expect(cx + r).toBeLessThanOrEqual(STAMP_IMAGE_WIDTH);
        expect(cy + r).toBeLessThanOrEqual(STAMP_IMAGE_HEIGHT);
      }
      for (const [i, a] of all.entries()) {
        for (const b of all.slice(i + 1)) {
          expect(Math.hypot(a.cx - b.cx, a.cy - b.cy)).toBeGreaterThan(
            a.r + b.r,
          );
        }
      }
    },
  );

  it("n'injecte pas une couleur invalide dans le SVG", () => {
    const svg = stampImageSvg({ ...COLORS, primary: '"/><script/>' }, 10, 1);

    expect(svg).not.toContain('<script');
  });
});

describe('renderStampImage', () => {
  it('produit un PNG de 1032 × 336', () => {
    const png = renderStampImage(COLORS, 10, 3);

    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(png.readUInt32BE(16)).toBe(1032);
    expect(png.readUInt32BE(20)).toBe(336);
  });
});

describe('stampImageVersion', () => {
  it('change avec updatedAt', () => {
    const merchant = {
      updatedAt: '2026-11-30T10:00:00.000Z',
    } as MerchantRecord;

    expect(stampImageVersion(merchant)).toMatch(/^[0-9a-f]{10}$/);
    expect(stampImageVersion(merchant)).toBe(
      stampImageVersion({ ...merchant }),
    );
    expect(
      stampImageVersion({ ...merchant, updatedAt: '2026-11-30T10:00:01.000Z' }),
    ).not.toBe(stampImageVersion(merchant));
  });
});

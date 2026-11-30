import { Resvg } from '@resvg/resvg-js';
import { createHash } from 'node:crypto';
import type {
  MerchantColors,
  MerchantRecord,
} from '../merchants/merchant.model';

/** Recommended size of a Google Wallet hero image. */
export const STAMP_IMAGE_WIDTH = 1032;
export const STAMP_IMAGE_HEIGHT = 336;

const MARGIN = 48;
/** Share of a grid cell taken by the stamp circle. */
const FILL_RATIO = 0.8;

interface StampSlot {
  cx: number;
  cy: number;
  r: number;
}

/** One row up to 6 stamps, two rows above (ceil(n / 2) per row). */
function stampSlots(stampsRequired: number): StampSlot[] {
  const rows = stampsRequired > 6 ? 2 : 1;
  const perRow = Math.ceil(stampsRequired / rows);
  const cell = Math.min(
    (STAMP_IMAGE_WIDTH - 2 * MARGIN) / perRow,
    (STAMP_IMAGE_HEIGHT - 2 * MARGIN) / rows,
  );
  const r = round((cell / 2) * FILL_RATIO);
  const top = (STAMP_IMAGE_HEIGHT - rows * cell) / 2;
  const slots: StampSlot[] = [];
  for (let index = 0; index < stampsRequired; index++) {
    const row = Math.floor(index / perRow);
    const inRow = Math.min(perRow, stampsRequired - row * perRow);
    const left = (STAMP_IMAGE_WIDTH - inRow * cell) / 2;
    slots.push({
      cx: round(left + (index % perRow) * cell + cell / 2),
      cy: round(top + row * cell + cell / 2),
      r,
    });
  }
  return slots;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Only `#rgb` / `#rrggbb` reach the SVG; anything else falls back to black. */
function color(value: string): string {
  return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value) ? value : '#000000';
}

function checkmark({ cx, cy, r }: StampSlot, stroke: string): string {
  const points = [
    [cx - 0.42 * r, cy + 0.02 * r],
    [cx - 0.12 * r, cy + 0.32 * r],
    [cx + 0.44 * r, cy - 0.3 * r],
  ]
    .map(([x, y]) => `${round(x)},${round(y)}`)
    .join(' ');
  return `<polyline points="${points}" fill="none" stroke="${stroke}" stroke-width="${round(0.16 * r)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** The stamps grid, without any text (the counter is a Google field). */
export function stampImageSvg(
  colors: MerchantColors,
  stampsRequired: number,
  stamps: number,
): string {
  const filled = color(colors.primary);
  const empty = color(colors.stampEmpty);
  const tick = color(colors.onPrimary);
  const shapes = stampSlots(stampsRequired).map((slot, index) =>
    index < stamps
      ? `<circle cx="${slot.cx}" cy="${slot.cy}" r="${slot.r}" fill="${filled}"/>${checkmark(slot, tick)}`
      : `<circle cx="${slot.cx}" cy="${slot.cy}" r="${slot.r}" fill="${empty}"/>`,
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${STAMP_IMAGE_WIDTH}" height="${STAMP_IMAGE_HEIGHT}" viewBox="0 0 ${STAMP_IMAGE_WIDTH} ${STAMP_IMAGE_HEIGHT}">`,
    `<rect width="100%" height="100%" fill="${color(colors.background)}"/>`,
    ...shapes,
    '</svg>',
  ].join('');
}

/** The stamps grid as a PNG. */
export function renderStampImage(
  colors: MerchantColors,
  stampsRequired: number,
  stamps: number,
): Buffer {
  return new Resvg(stampImageSvg(colors, stampsRequired, stamps))
    .render()
    .asPng();
}

/** Changes whenever the merchant (theme, stamps required) changes: part of the image URL. */
export function stampImageVersion(merchant: MerchantRecord): string {
  return createHash('sha256')
    .update(merchant.updatedAt)
    .digest('hex')
    .slice(0, 10);
}

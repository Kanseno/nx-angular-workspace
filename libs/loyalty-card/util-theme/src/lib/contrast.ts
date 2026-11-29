const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function relativeLuminance(hex: string): number {
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Expected a hex color (#rgb or #rrggbb), got "${hex}"`);
  }
  const digits =
    hex.length === 4
      ? [...hex.slice(1)].map((d) => d + d).join('')
      : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(digits.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.x contrast ratio between two hex colors, from 1 (none) to 21 (black on white).
 * AA requires 4.5 for normal text, 3 for large text and non-text UI elements.
 */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

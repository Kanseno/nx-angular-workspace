import { logoFileError, MAX_LOGO_BYTES } from './merchant.models';

const file = (type: string, size = 10): File =>
  new File([new Uint8Array(size)], 'logo', { type });

describe('logoFileError', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp'])('accepts %s', (type) => {
    expect(logoFileError(file(type))).toBeNull();
  });

  it('refuses an SVG', () => {
    expect(logoFileError(file('image/svg+xml'))).toMatch(
      /PNG, un JPEG ou un WebP/,
    );
  });

  it('refuses a file over 1 MB', () => {
    expect(logoFileError(file('image/png', MAX_LOGO_BYTES + 1))).toMatch(
      /1 Mo/,
    );
  });
});

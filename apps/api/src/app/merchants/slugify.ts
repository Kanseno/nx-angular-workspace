/** `Café Lumière !` → `cafe-lumiere`. Falls back to `restaurant` when nothing is left. */
export function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'restaurant';
}

/** First of `base`, `base-2`, `base-3`… for which `taken` is false. */
export function uniqueSlug(
  base: string,
  taken: (id: string) => boolean,
): string {
  if (!taken(base)) {
    return base;
  }
  let n = 2;
  while (taken(`${base}-${n}`)) {
    n++;
  }
  return `${base}-${n}`;
}

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('loyalty card page', () => {
  test('is server-rendered with merchant, reward and stamp count', async ({
    request,
  }) => {
    const response = await request.get('/card/demo-fournil');
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('Le Fournil d’Élise');
    expect(html).toContain('Une viennoiserie offerte');
    expect(html).toContain('3 tampons sur 10');
  });

  test('answers 404 for an unknown card token', async ({ request }) => {
    const response = await request.get('/card/does-not-exist');
    expect(response.status()).toBe(404);
  });

  test('answers 404 for the demo card of an unknown merchant', async ({
    request,
  }) => {
    const response = await request.get('/card/demo-inconnu');
    expect(response.status()).toBe(404);
  });

  test('renders the card readable and fully on screen', async ({ page }) => {
    await page.goto('/card/demo-fournil');
    const card = page.locator('lc-loyalty-card');
    await expect(
      card.getByRole('heading', { name: 'Le Fournil d’Élise' }),
    ).toBeVisible();
    await expect(card.locator('.card__count')).toHaveText('3/10');
    await expect(card.locator('.stamp')).toHaveCount(10);
    await expect(card.locator('.stamp--filled')).toHaveCount(3);
    // Once Rive is live the HTML card is visually hidden (kept for screen
    // readers) and the canvas shows instead: check the visible host.
    await expect(page.locator('lc-rive-card')).toBeInViewport({ ratio: 1 });

    const noHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(noHorizontalScroll).toBe(true);
  });

  test('skins the same card with another merchant theme', async ({ page }) => {
    await page.goto('/card/demo-fournil');
    const fournilBackground = await page
      .locator('lc-loyalty-card')
      .evaluate((el) => getComputedStyle(el).backgroundColor);

    await page.goto('/card/demo-lumiere');
    const card = page.locator('lc-loyalty-card');
    await expect(
      card.getByRole('heading', { name: 'Café Lumière' }),
    ).toBeVisible();
    await expect(card.locator('.card__count')).toHaveText('5/8');
    // Seeded logo, served by the API under a new name on every upload.
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /^\/api\/merchant-logos\/lumiere-[0-9a-f]{6}\.png$/,
    );
    const lumiereBackground = await card.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(lumiereBackground).not.toBe(fournilBackground);
  });

  for (const token of [
    'demo-fournil',
    'demo-lumiere',
    'demo-fournil-complete',
  ]) {
    test(`has no WCAG AA violations (${token})`, async ({ page }) => {
      await page.goto(`/card/${token}`);
      await expect(page.locator('lc-loyalty-card')).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(WCAG_AA)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});

test.describe('static pages', () => {
  for (const path of ['/', '/mentions-legales']) {
    test(`${path} renders without WCAG AA violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(WCAG_AA)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});

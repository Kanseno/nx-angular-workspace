import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const API = 'http://localhost:3000';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  expect(results.violations).toEqual([]);
}

// The tests share one database: run them in order.
test.describe.configure({ mode: 'serial' });

test.describe('merchants back office', () => {
  test('lists the seeded merchants without WCAG AA violations', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/restaurants$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Restaurants' }),
    ).toBeVisible();
    await expect(
      page.getByRole('rowheader', { name: 'Le Fournil d’Élise' }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('the form has no WCAG AA violations', async ({ page }) => {
    await page.goto('/restaurants/nouveau');
    await expect(
      page.getByRole('heading', { name: 'Ajouter un restaurant' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Créer le restaurant' }).click();
    await expect(page.getByText('Le nom est obligatoire.')).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('creates, activates and deletes a merchant', async ({
    page,
    request,
  }) => {
    await page.goto('/restaurants');
    await page.getByRole('link', { name: 'Ajouter' }).click();
    await page.getByLabel('Nom du restaurant').fill('Chez Margot');
    await page.getByRole('radio', { name: 'Artisanale' }).check();
    await page.getByRole('button', { name: 'Créer le restaurant' }).click();

    await expect(page).toHaveURL(/\/restaurants$/);
    const toggle = page.getByRole('switch', { name: 'Actif : Chez Margot' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(
      (await request.get(`${API}/api/merchants/chez-margot`)).status(),
    ).toBe(404);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(toggle).toBeEnabled();
    expect(
      (await request.get(`${API}/api/merchants/chez-margot`)).status(),
    ).toBe(200);

    await page.getByRole('button', { name: 'Supprimer Chez Margot' }).click();
    const dialog = page.getByRole('dialog', {
      name: 'Supprimer « Chez Margot » ?',
    });
    await expect(dialog).toContainText('ne s’afficheront plus');
    await expect(dialog.getByRole('button', { name: 'Annuler' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Supprimer' }).click();

    await expect(
      page.getByRole('rowheader', { name: 'Chez Margot' }),
    ).toHaveCount(0);
    expect(
      (await request.get(`${API}/api/merchants/chez-margot`)).status(),
    ).toBe(404);
  });
});

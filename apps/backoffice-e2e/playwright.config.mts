import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { getReadyUrl, workspaceRoot } from '@nx/devkit';

// getReadyUrl moves the address to the port the dev server task reported.
const baseURL = process.env['BASE_URL'] || getReadyUrl('http://localhost:4400');

/**
 * See https://playwright.dev/docs/test-configuration.
 *
 * Generated as a .mts file so Node forces ESM regardless of workspace `type`.
 */
export default defineConfig({
  ...nxE2EPreset(import.meta.dirname, { testDir: './src' }),
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  webServer: [
    // Fresh, seeded database (Fournil, Lumière, Pizzapéro) on every run.
    {
      command: 'npx nx run api:serve-e2e',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: true,
      cwd: workspaceRoot,
    },
    // The dev server (also in CI) proxies /api to the API; a static server would not.
    {
      command: 'npx nx run backoffice:serve',
      url: getReadyUrl('http://localhost:4400'),
      reuseExistingServer: true,
      cwd: workspaceRoot,
    },
  ],
  // One browser: the tests share the API's database.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});

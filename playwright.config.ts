import { defineConfig, devices } from '@playwright/test';

// Selected end-to-end flows only; the engine is covered by Vitest.
// One worker keeps resource use low. Set PW_CHROMIUM_PATH to use an already
// installed Chromium instead of downloading Playwright's pinned build.
const executablePath = process.env.PW_CHROMIUM_PATH;
// Vite allows one dev server per project, so e2e reuses a running `pnpm dev`
// (default port 5173) or starts one there.
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173/';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } }],
  webServer: {
    command: 'pnpm exec vite --port 5173 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});

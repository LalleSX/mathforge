import { defineConfig, devices } from '@playwright/test';

// Selected end-to-end flows only; the engine is covered by Vitest.
// One worker keeps resource use low. Set PW_CHROMIUM_PATH to use an already
// installed Chromium instead of downloading Playwright's pinned build.
const executablePath = process.env.PW_CHROMIUM_PATH;
// The tests run against a fresh production build. Every test starts with an empty
// browser cache, and the dev server then sends 60-140 separate modules per page.
// Set E2E_BASE_URL to test a server that is already running, such as `pnpm dev`.
const runningServer = process.env.E2E_BASE_URL;
const baseURL = runningServer ?? 'http://localhost:4173/';
const outDir = 'node_modules/.cache/e2e-dist';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL,
    // A trace copies the whole page after every step, also in tests that pass.
    // To study a failure, run that test again with `--trace on`.
    trace: 'off',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } }],
  // Never reuse a server found on the port: it could be serving an older build.
  webServer: runningServer
    ? undefined
    : {
        command: `pnpm exec vite build --outDir ${outDir} && pnpm exec vite preview --outDir ${outDir} --port 4173 --strictPort`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});

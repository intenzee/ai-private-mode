import { defineConfig, devices } from '@playwright/test';

const PORT = 4311;
const FAILING_PORT = 4312;
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };

/** Everything runs against production builds, never the dev server. */
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  workers: 5,
  timeout: 25_000,
  expect: { timeout: 8_000 },
  reporter: 'list',
  use: { browserName: 'chromium', baseURL: `http://localhost:${PORT}`, permissions: ['clipboard-read', 'clipboard-write'] },
  projects: [
    { name: 'phone', use: phone, testIgnore: 'failing-engine.e2e.ts' },
    { name: 'laptop', use: { viewport: { width: 1366, height: 800 } }, testMatch: 'flow.e2e.ts' },
    { name: 'failing engine', use: { ...phone, baseURL: `http://localhost:${FAILING_PORT}` }, testMatch: 'failing-engine.e2e.ts' },
  ],
  webServer: [
    { command: `npx vite build --logLevel warn && npx vite preview --port ${PORT} --strictPort`, port: PORT, cwd: import.meta.dirname },
    {
      command: `npx vite build --logLevel warn -c tests/failing-engine/vite.config.ts && npx vite preview tests/failing-engine -c vite.config.ts --outDir ../../test-results-build/dist --port ${FAILING_PORT} --strictPort`,
      port: FAILING_PORT, cwd: import.meta.dirname,
    },
  ],
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Browser tests (*.e2e.ts) run through Playwright, not here.
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts', 'eval/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});

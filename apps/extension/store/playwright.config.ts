import { defineConfig } from '@playwright/test';

/** Makes the store pictures: npm run pictures -w @pm/extension */
export default defineConfig({ testDir: '.', testMatch: 'pictures.ts', globalSetup: '../e2e/setup.ts', outputDir: '../test-results/store', workers: 1, timeout: 50_000, reporter: 'list' });

import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'recette-reelle.test.mjs', workers: 1, timeout: 90000,
  use: { browserName: 'chromium', baseURL: 'http://127.0.0.1:18088', trace: 'retain-on-failure' },
});

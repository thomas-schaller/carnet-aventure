import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  timeout: 60000,
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:4215',
    viewport: { width: 1440, height: 1000 },
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    cwd: fileURLToPath(new URL('../../aventure-ui/', import.meta.url)),
    command: 'npm start -- --host 127.0.0.1 --port 4215',
    url: 'http://127.0.0.1:4215',
    reuseExistingServer: false,
    timeout: 180000,
  },
});

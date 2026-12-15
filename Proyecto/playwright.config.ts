import { defineConfig } from '@playwright/test';

const e2ePort = process.env.E2E_PORT || '3100';

export default defineConfig({
  timeout: 60_000,
  testDir: './tests/e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${e2ePort}`,
    browserName: 'chromium',
    headless: true,
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${e2ePort} --strictPort`,
    url: `http://127.0.0.1:${e2ePort}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      VITE_SUPABASE_URL: process.env.SUPABASE_URL || '',
      VITE_SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
    },
  },
});

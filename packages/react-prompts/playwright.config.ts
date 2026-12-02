import { defineConfig, devices } from '@playwright/experimental-ct-react';

export default defineConfig({
  testDir: './component-tests',
  testMatch: '**/*.component-browser-spec.tsx',
  timeout: 10_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    trace: 'on-first-retry',
    ctPort: 3137,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

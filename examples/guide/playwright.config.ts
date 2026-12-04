import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5189', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Test the production build, which is what GitHub Pages serves.
    command: 'npm run build && npm run preview',
    url: 'http://127.0.0.1:5189',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});

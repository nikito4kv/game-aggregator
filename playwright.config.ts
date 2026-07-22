import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:5173' },
  webServer: [
    {
      command: 'npm run start:prod --workspace @betcraft/api',
      url: 'http://127.0.0.1:3001/games',
      reuseExistingServer: false,
    },
    {
      command: 'npm run preview --workspace @betcraft/web -- --port 5173',
      url: 'http://127.0.0.1:5173/casino',
      reuseExistingServer: false,
    },
  ],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

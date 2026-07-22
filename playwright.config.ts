import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:5173' },
  webServer: [
    // Процессы запускаются напрямую, без обёртки npm-скрипта: иначе Playwright
    // гасит обёртку, а дочерний node переживает прогон и занимает порт.
    {
      command: 'node scripts/dev-aggregators.mjs',
      url: 'http://127.0.0.1:4101/games',
      reuseExistingServer: false,
    },
    {
      command: 'node apps/api/dist/server.js',
      url: 'http://127.0.0.1:3001/games',
      reuseExistingServer: false,
    },
    {
      command: 'npx vite preview --host 127.0.0.1 --port 5173',
      cwd: 'apps/web',
      url: 'http://127.0.0.1:5173/casino',
      reuseExistingServer: false,
    },
  ],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3001', rewrite: (path) => path.replace(/^\/api/, '') },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
    include: ['tests/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      thresholds: { lines: 80, branches: 80 },
      include: ['src/**'],
      // точка входа: не тестируется напрямую, только через компоненты
      exclude: ['src/main.tsx'],
    },
  },
})

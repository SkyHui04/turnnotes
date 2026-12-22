import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5174'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: {
    // Let the test server run alongside the normal dev server on port 5173.
    command: 'npm run dev -- --port 5174 --bypass-lock',
    url: baseURL,
  },
})

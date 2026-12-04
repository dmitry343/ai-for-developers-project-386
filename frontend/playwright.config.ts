import { defineConfig, devices } from '@playwright/test'

// Separate from `npm run dev` (3000), so the tests never hit a running dev server.
const port = 3100
const baseURL = `http://localhost:${port}`

// E2E tests run against the production build, which catches SSR errors the dev server hides.
// Only Chromium for now: see docs/adr/0001-playwright-e2e-for-frontend.md.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && node .output/server/index.mjs',
    url: baseURL,
    env: { PORT: String(port) },
    // Always test a fresh build of the current code, never a server left running.
    reuseExistingServer: false,
    timeout: 180_000,
  },
})

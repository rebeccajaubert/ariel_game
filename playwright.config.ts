import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['iPhone 15'] } },
  ],
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: [
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4173/gift-escape-game/',
    },
    {
      command: 'npm run build:dev && npm run preview -- --outDir dist-dev --host 127.0.0.1 --port 4174 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4174/gift-escape-game/',
    },
  ],
})

import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 45000,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://127.0.0.1:4187/suzhe_blog/',
    locale: 'zh-CN',
    contextOptions: { reducedMotion: 'reduce' },
    launchOptions: {
      executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined,
    },
  },
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4187',
    url: 'http://127.0.0.1:4187/suzhe_blog/',
    reuseExistingServer: false,
  },
})

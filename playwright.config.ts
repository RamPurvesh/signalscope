import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 6000 },
  use: {
    baseURL: 'http://127.0.0.1:3177',
    viewport: { width: 1440, height: 960 },
    launchOptions: { executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined },
  },
  webServer: {
    command: 'PORT=3177 HOST=127.0.0.1 DB_FILE=:memory: npm start',
    port: 3177,
    timeout: 30000,
  },
})

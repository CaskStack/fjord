import { defineConfig } from '@playwright/test'
import studio from './playwright.config.mjs'

export default defineConfig({
  ...studio,
  testIgnore: [],
  testMatch: '**/draft*.spec.mjs',
  use: { ...studio.use, baseURL: 'http://127.0.0.1:8088' },
  webServer: {
    cwd: './examples/laravel-go',
    command: 'go run .',
    url: 'http://127.0.0.1:8088',
    timeout: 120_000,
  },
})

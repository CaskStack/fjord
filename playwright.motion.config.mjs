import {defineConfig} from '@playwright/test'
import studio from './playwright.config.mjs'

// The main browser job already covers Chromium. Do not pass Chromium's
// executable path or SwiftShader flags to the other engines.
export default defineConfig({
  testDir: studio.testDir,
  testMatch: ['**/studio-{motion,blocks,assistant}.spec.mjs','**/regressions-*.spec.mjs'],
  use: {baseURL: studio.use.baseURL},
  webServer: studio.webServer,
  projects: ['firefox','webkit'].map(browserName => ({name:browserName, use:{browserName}})),
  reporter: process.env.GITHUB_ACTIONS ? [['list'],['github']] : 'list',
})

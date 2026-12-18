import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const registry = JSON.parse(readFileSync('dist/registry.json', 'utf8'))

test('fallback copy returns focus to the Copy prompt button', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }))
  await page.goto('/dist/docs/index.html#Slider')
  await page.evaluate(() => { document.execCommand = () => true })
  const button = page.getByRole('button', { name: 'Copy prompt for AI agent' })
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
  await expect(button).toBeFocused()
})

test('gallery prompt example comes from reference data, not gallery demo scaffolding', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dist/components/index.html#/AgentRun')
  await page.getByRole('button', { name: 'Copy prompt for AI agent' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  const reference = registry.components.find(c => c.name === 'AgentRun').code
  expect(text).not.toContain('setTimeout')
  expect(text).toContain(reference.split('\n')[0])
})

test('a second copy is announced again', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dist/docs/index.html#Slider')
  const button = page.getByRole('button', { name: 'Copy prompt for AI agent' })
  await button.click()
  const status = page.locator('.copy-prompt [role=status]')
  await expect(status).toHaveText('Copied')
  await status.evaluate(el => { window.__mutations = 0; new MutationObserver(r => { window.__mutations += r.length }).observe(el, { childList: true, characterData: true, subtree: true }) })
  await button.click()
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => window.__mutations)).toBeGreaterThan(0)
})

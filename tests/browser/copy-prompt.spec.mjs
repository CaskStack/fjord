import { test, expect } from '@playwright/test'

test('docs copy prompt button copies a generated prompt and announces it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dist/docs/index.html#Slider')
  await page.getByRole('button', { name: 'Copy prompt for AI agent' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).toContain('Slider')
  expect(text).toContain('@caskstack/fjord-react')
  expect(text).toContain('prefers-reduced-motion')
})

test('copy prompt falls back when the async clipboard is unavailable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }))
  await page.goto('/dist/docs/index.html#Slider')
  await page.evaluate(() => { document.execCommand = () => true })
  await page.getByRole('button', { name: 'Copy prompt for AI agent' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
})

test('gallery detail has a copy prompt button', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/dist/components/index.html#/Slider')
  await page.getByRole('button', { name: 'Copy prompt for AI agent' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible()
})

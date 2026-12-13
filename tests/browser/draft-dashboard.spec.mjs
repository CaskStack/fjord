import {test, expect} from '@playwright/test'

test('analytics periods and channel visibility stay independent',async ({page}) => {
  await page.goto('/dashboard')
  await expect(page.getByRole('heading',{name:'Campaign analytics'})).toBeVisible()
  const status = page.getByRole('status')
  const table = page.getByRole('table',{name:'Channel breakdown'})
  const toggle = page.getByLabel('Show channel breakdown')
  await expect(status).toContainText('Last 7 days · 1,200 delivered · 120 clicks')
  await expect(table).toBeVisible()
  await toggle.uncheck()
  await page.getByLabel('Reporting period').selectOption('30')
  await expect(status).toContainText('Last 30 days · 5,000 delivered · 750 clicks')
  await expect(table).toBeHidden()
  await toggle.check()
  await expect(table).toBeVisible()
})

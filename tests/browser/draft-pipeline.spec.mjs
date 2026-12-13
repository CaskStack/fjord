import {test, expect} from '@playwright/test'

test('campaign handoffs persist in the session and allow a return to writing', async ({page}) => {
  await page.goto('/pipeline')
  const stage = page.getByRole('status')
  await expect(stage).toHaveText('Current stage · Brief')
  for (const name of ['Writing','Review','Writing']) {
    await page.getByLabel('Move to').selectOption({label:name})
    await page.getByRole('button',{name:'Move campaign'}).click()
    await expect(stage).toHaveText('Current stage · '+name)
  }
  await page.reload()
  await expect(stage).toHaveText('Current stage · Writing')
})

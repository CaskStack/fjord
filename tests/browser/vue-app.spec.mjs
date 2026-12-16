import {test,expect} from '@playwright/test'

test('Vue newsletter keeps changes across tabs and restores focus on Escape',async({page})=>{
  await page.setViewportSize({width:320,height:720})
  await page.goto('/dist/vue/')
  await page.getByLabel('Subject').fill('Wine club')
  await page.getByLabel('Delivery').selectOption('monthly')
  const preview=page.getByRole('button',{name:'Preview'})
  await preview.click()
  await expect(page.getByRole('dialog')).toContainText('Wine club · monthly')
  await page.keyboard.press('Escape')
  await expect(preview).toBeFocused()
  await page.getByRole('tab',{name:'Summary'}).click()
  await expect(page.getByRole('tabpanel')).toContainText('Wine club · monthly')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

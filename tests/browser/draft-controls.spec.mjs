import {test,expect} from '@playwright/test'

test('Go serves enhanced native controls without the React bundle',async ({page})=>{
  await page.goto('/controls')
  await expect(page.getByRole('heading',{name:'Campaign details'})).toBeVisible()
  await expect(page.locator('script')).toHaveCount(1)
  await expect(page.locator('script')).toHaveAttribute('src','/dist/controls.js')
  await page.getByRole('tab',{name:'Summary'}).press('ArrowRight')
  await expect(page.getByRole('tabpanel')).toContainText('Club members')
  await page.getByRole('button',{name:'Delivery notes'}).click()
  await expect(page.getByText('Times use the winery time zone.')).toBeVisible()
  const trigger = page.getByRole('button',{name:'Open preview'})
  await trigger.click()
  await expect(page.getByRole('dialog',{name:'Campaign preview'})).toBeVisible()
  await page.getByRole('button',{name:'Close'}).click()
  await expect(trigger).toBeFocused()
})

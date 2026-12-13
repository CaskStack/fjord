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

test('workspace links work before enhancement and through keyboard menu navigation', async ({browser, page}) => {
  const plain = await browser.newPage({javaScriptEnabled:false})
  try {
    await plain.goto(new URL('/controls', test.info().project.use.baseURL).href)
    await expect(plain.getByRole('link',{name:'Analytics'})).toBeVisible()
    await expect(plain.getByRole('button',{name:'Open workspace'})).toHaveCount(0)
  } finally {
    await plain.close()
  }
  await page.goto('/controls')
  const open = page.getByRole('button',{name:'Open workspace'})
  await open.press('ArrowDown')
  await expect(page.getByRole('menuitem',{name:'Draft editor'})).toBeFocused()
  await page.keyboard.press('End')
  await expect(page.getByRole('menuitem',{name:'Analytics'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/dashboard$/)
})

test('Go appearance controls work without client scripting at phone width', async ({browser,baseURL})=>{
  const page = await browser.newPage({javaScriptEnabled:false,baseURL,viewport:{width:320,height:720}})
  try {
    await page.goto('/controls')
    await page.getByText('Appearance',{exact:true}).click()
    await page.getByLabel('Material').selectOption('elevated')
    await page.getByLabel('Theme').selectOption('dark')
    await page.getByLabel('Background').selectOption('sunset')
    await page.getByRole('button',{name:'Apply appearance'}).click()
    await expect(page.locator('html')).toHaveAttribute('data-fjord-mode','dark')
    await expect(page.locator('body')).toHaveAttribute('data-fjord-material','elevated')
    await expect(page.locator('body')).toHaveAttribute('data-fjord-background','sunset')
    await expect(page.locator('main')).toHaveCSS('backdrop-filter',/blur\(24px\)/)
    await page.getByText('Appearance',{exact:true}).click()
    await expect(page.getByLabel('Material')).toHaveValue('elevated')
    await page.getByLabel('Material').selectOption('solid')
    await page.getByRole('button',{name:'Apply appearance'}).click()
    await expect(page.locator('body')).toHaveAttribute('data-fjord-material','solid')
    await expect(page.locator('main')).toHaveCSS('backdrop-filter','none')
  } finally {
    await page.close()
  }
})

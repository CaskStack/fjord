import {test, expect} from '@playwright/test'

// 320 CSS pixels also models the reflow width of a 1280px viewport at 400%.
test.use({viewport:{width:320,height:720}, forcedColors:'active', reducedMotion:'reduce'})

test('keyboard card moves retain focus and announce the new position', async ({page}) => {
  await page.goto('/dist/docs/index.html#workflow')
  const flow = page.locator('.flow-demo')
  const move = flow.getByLabel('Move Spring release to')
  const status = flow.locator('.fj-kanban-status')
  await flow.getByRole('button',{name:'Move Spring release down'}).press('Enter')
  await expect(move).toBeFocused()
  await expect(status).toHaveText('Spring release moved to Draft, position 2 of 2.')
  await page.keyboard.press('ArrowDown')
  await expect(move).toHaveValue('review')
  await expect(move).toBeFocused()
  await expect(move).toBeInViewport()
  await expect(status).toHaveText('Spring release moved to In review, position 2 of 2.')
})

test('the active grid cell stays visible across virtual row and column boundaries', async ({page}) => {
  await page.goto('/dist/docs/index.html#workflow')
  const flow = page.locator('.flow-demo')
  await flow.getByRole('radio',{name:'Board'}).press('ArrowRight')
  const grid = flow.getByRole('grid',{name:'Audience members'})
  await grid.focus()
  for (const [key,row,column] of [['Control+End',10001,3],['ArrowUp',10000,3],['Control+Home',1,0]]) {
    await page.keyboard.press(key)
    const cell = grid.locator('[aria-rowindex="'+row+'"] > *').nth(column)
    await expect(grid).toBeFocused()
    await expect(cell).toHaveAttribute('data-active','true')
    await expect(grid).toHaveAttribute('aria-activedescendant',await cell.getAttribute('id'))
    await expect(cell).toBeInViewport({ratio:0.98})
    await expect(cell).toHaveCSS('outline-style','solid')
  }
})

test('enlarged dialog text reflows and keyboard focus returns after dismissal', async ({page}) => {
  await page.goto('/dist/docs/index.html#GlassDialog')
  await page.addStyleTag({content:'html { font-size: 200% !important }'})
  for (const width of [1280, 820, 720, 610, 375, 320]) {
    await page.setViewportSize({width,height:720})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  const browse = page.getByRole('button',{name:'Browse'})
  await browse.press('Enter')
  const search = page.getByRole('searchbox')
  await expect(search).toBeFocused()
  await expect(search).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(browse).toBeFocused()
  const trigger = page.getByRole('button',{name:'Actions',exact:true}).first()
  await trigger.press('Enter')
  await expect(page.getByRole('menuitem',{name:'Rename draft'})).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog',{name:'Rename draft'})
  await expect(dialog.getByRole('button',{name:'Close'})).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByLabel('Draft name')).toBeFocused()
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toBeInViewport()
})

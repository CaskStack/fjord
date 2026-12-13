import { test, expect } from '@playwright/test'

async function mount(page) {
  await page.goto('/packages/css/style.css')
  await page.evaluate(async () => {
    const {mountFjord} = await import('/packages/dom/index.js')
    document.body.innerHTML = `
      <link rel="stylesheet" href="/packages/css/style.css">
      <button id="before">Before</button>
      <div id="root">
        <div class="fj-glass-dropdown">
          <button type="button" class="fj-liquid" data-fj-menu="actions" hidden>Actions</button>
          <div class="fj-liquid fj-glass-menu" id="actions">
            <button disabled>Disabled</button>
            <button hidden>Private</button>
            <button type="button"><span>Edit</span></button>
            <a href="#blocked" aria-disabled="true">Unavailable</a>
            <a href="#view">View</a>
          </div>
        </div>
        <button data-fj-menu="missing" hidden>Missing</button>
      </div>
      <button id="after">After</button>`
    const root = document.querySelector('#root')
    window.beforeMount = root.innerHTML
    window.menuApi = mountFjord(root)
    window.menuApi2 = mountFjord(root)
  })
}

test('menus enhance native actions, skip disabled items, wrap and preserve tab order', async ({page}) => {
  await mount(page)
  const button = page.getByRole('button',{name:'Actions'})
  const panel = page.getByRole('menu',{name:'Actions'})
  const edit = page.getByRole('menuitem',{name:'Edit'})
  const view = page.getByRole('menuitem',{name:'View'})
  await expect(button).toHaveAttribute('aria-haspopup','menu')
  await expect(button).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('[data-fj-menu=missing]')).toBeHidden()
  await button.press('ArrowUp')
  await expect(panel).toBeVisible()
  await expect(panel.locator("button[hidden]")).toBeHidden()
  await expect(view).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(edit).toBeFocused()
  await page.keyboard.press('v')
  await expect(view).toBeFocused()
  await page.keyboard.press('Home')
  await expect(edit).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await expect(page.locator('#actions')).toBeHidden()
  await button.press('Space')
  await expect(edit).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#after')).toBeFocused()
  await button.press('Enter')
  await expect(edit).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator('#before')).toBeFocused()
  await button.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Space')
  await expect(button).toBeFocused()
  await expect(page).toHaveURL(/#view$/)
})

test('menu clicks, outside dismissal, markup changes and final teardown', async ({page}) => {
  await mount(page)
  const button = page.locator('[data-fj-menu=actions]')
  const panel = page.locator('#actions')
  await button.click()
  await panel.locator('[aria-disabled]').evaluate(link=>link.click())
  await expect(page).not.toHaveURL(/#blocked$/)
  await expect(panel).toBeVisible()
  await expect(panel.locator("button[hidden]")).toBeHidden()
  await panel.locator('span').click()
  await expect(button).toBeFocused()
  await expect(panel).toBeHidden()
  await button.click()
  await page.locator('#after').click()
  await expect(page.locator('#after')).toBeFocused()
  await expect(panel).toBeHidden()
  await button.click()
  await page.locator('#before').focus()
  await expect(panel).toBeHidden()
  await button.click()
  await button.click()
  await expect(panel).toBeHidden()
  await page.evaluate(()=>menuApi.destroy())
  await button.click()
  await panel.evaluate(el=>el.insertAdjacentHTML('beforeend','<button>Archive</button>'))
  const added = page.getByRole('menuitem',{name:'Archive'})
  await expect(added).toBeVisible()
  await page.keyboard.press('End')
  await expect(added).toBeFocused()
  await added.evaluate(el=>el.remove())
  await expect(panel.locator('button:enabled:not([hidden])')).toBeFocused()
  await page.evaluate(()=>menuApi2.destroy())
  await expect(panel).toBeVisible()
  await expect(panel.locator("button[hidden]")).toBeHidden()
  await expect(button).toBeHidden()
  expect(await page.locator('#root').evaluate(el=>el.innerHTML === window.beforeMount)).toBe(true)
})

import { test, expect } from '@playwright/test'

for (const native of [true, false]) {
  test(`contextual help with ${native ? 'native popovers' : 'inline fallback'}`, async ({page}) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    if (!native) await page.addInitScript(() => {
      Object.defineProperty(HTMLElement.prototype, 'showPopover', {value: undefined})
    })
    await page.goto('/examples/')
    const workspace = page.locator('#catalog')
    const controls = workspace.getByRole('tab', {name:'Controls'})
    await controls.click()
    const trigger = workspace.getByRole('button', {name:'Scheduling help', exact:true})
    const panel = workspace.getByRole('dialog', {name:'Scheduling help'})
    await trigger.press('Enter')
    await expect(panel).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(await panel.evaluate(el => el.matches(':popover-open'))).toBe(native)
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await expect(panel).toBeHidden()
    await trigger.click()
    await panel.getByRole('button', {name:'Close'}).click()
    await expect(trigger).toBeFocused()
    await trigger.click()
    await expect(panel).toBeVisible()
    await controls.click()
    await expect(panel).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(errors).toEqual([])
  })
}

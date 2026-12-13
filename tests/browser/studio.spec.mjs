import { test, expect } from '@playwright/test'

test('glass draws the supplied texture, releases resources and supports fallback', async ({page}) => {
  await page.goto('/packages/css/style.css')
  const result = await page.evaluate(async () => {
    const { mountGlass } = await import('/packages/glass/dist/index.js')
    const source = document.createElement('canvas')
    const target = document.createElement('canvas')
    const ctx = source.getContext('2d')
    ctx.fillStyle = '#20bf90'
    ctx.fillRect(0,0,300,150)
    const handle = mountGlass(target, source, {highlight:0})
    const gl = target.getContext('webgl2')
    const pixel = new Uint8Array(4)
    gl.readPixels(150,75,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const active = handle.active
    handle.destroy()
    handle.destroy()
    const unsupported = document.createElement('canvas')
    unsupported.getContext('2d')
    return [active, Array.from(pixel), handle.active, mountGlass(unsupported,source).active]
  })
  expect(result).toEqual([true,[32,191,144,255],false,false])
})

test('mobile studio controls, generated code and reduced motion', async ({page}) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/examples/')
  const orb = page.locator('#orb .fj-orb')
  await expect(orb).toHaveAttribute('data-state','thinking')
  for (const name of ['Plasma','Glacier','Aurora']) {
    await page.getByText(name,{exact:true}).first().click()
    await expect(orb).toHaveAttribute('data-appearance',name.toLowerCase())
    await expect(page.locator('#snippet')).toContainText(name.toLowerCase())
    expect(await orb.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0)
  }
  await page.locator('#size').press('ArrowRight')
  await expect(orb).toHaveCSS('width','192px')
  await page.locator('#settings label').filter({hasText:'Success'}).click()
  await expect(orb).toHaveAttribute('data-state','success')
  await page.locator('#mode').click()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  expect(errors).toEqual([])
})

test('native form previews support keyboard interaction and reset', async ({page}) => {
  await page.goto('/examples/')
  const form = page.locator('#controls-preview')
  const toggle = form.getByRole('switch', {name:'Notifications'})
  const checkbox = form.getByRole('checkbox', {name:'Receive updates'})
  const select = form.getByRole('combobox', {name:'Frequency'})
  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).not.toBeChecked()
  await page.keyboard.press('Tab')
  await expect(checkbox).toBeFocused()
  await page.keyboard.press('Space')
  await expect(checkbox).toBeChecked()
  await select.selectOption('weekly')
  await expect(select).toHaveValue('weekly')
  await form.getByRole('button', {name:'Reset controls'}).click()
  await expect(toggle).toBeChecked()
  await expect(checkbox).not.toBeChecked()
  await expect(select).toHaveValue('daily')
})

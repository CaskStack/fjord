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
  await expect(orb).toHaveAttribute('data-state','working')
  for (const name of ['Nebula','Plasma','Glacier','Aurora']) {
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

test('bundled public studio renders the campaign workspace', async ({page}) => {
  await page.goto('/dist/index.html#workspace')
  const workspace = page.locator('#catalog')
  await expect(workspace.getByRole('button',{name:'Add event'})).toBeVisible()
  await workspace.getByRole('tab',{name:'Reports'}).click()
  await workspace.getByRole('searchbox').fill('No such campaign')
  await expect(workspace.locator('tbody input')).toHaveCount(0)
  await workspace.getByRole('tab',{name:'Controls'}).click()
  await workspace.getByRole('button',{name:'Review draft'}).click()
  await expect(workspace.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(workspace.getByRole('dialog')).toHaveCount(0)
})

test('commands, charts, drag scheduling and WebGL toggle work in the public build', async ({page})=>{
  await page.goto('/dist/index.html')
  await page.locator('#settings label').filter({hasText:'Aurora'}).click()
  await expect(page.locator('#gpu')).toBeChecked()
  await expect(page.locator('#orb canvas')).toHaveCount(1)
  await page.locator('#gpu').uncheck()
  await expect(page.locator('#orb canvas')).toHaveCount(0)
  const workspace = page.locator('#catalog')
  await workspace.locator('.fj-cal-event').first().dragTo(workspace.locator('[data-date="2026-12-15"]'))
  await expect(workspace.locator('.fj-cal-event').first().locator('time')).toHaveAttribute('datetime',/2026-12-15/)
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox',{name:'Search commands'}).fill('analytics')
  await page.keyboard.press('Enter')
  await expect(workspace.locator('figure:visible')).toHaveCount(2)
  await workspace.getByRole('button',{name:'SMS',exact:true}).click()
  await expect(workspace.locator('.fj-metric').first()).toContainText('1,840')
})

test('theme switching works with native transitions, reduced motion and no API', async ({page}) => {
  await page.goto('/dist/index.html')
  await page.evaluate(() => {
    window.transitions = 0
    const native = document.startViewTransition.bind(document)
    document.startViewTransition = change => {
      window.transitions++
      return native(change)
    }
  })
  const theme = page.locator('#mode')
  await theme.click()
  await expect(theme).toHaveText('Dark mode')
  await page.emulateMedia({reducedMotion:'reduce'})
  await theme.click()
  await expect(theme).toHaveText('Light mode')
  expect(await page.evaluate(()=>window.transitions)).toEqual(1)
  await page.evaluate(()=>{document.startViewTransition = undefined})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await theme.click()
  await expect(theme).toHaveText('Dark mode')
})

test('nine particle motions draw, freeze, recolor and release their canvas', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/dist/index.html')
  const tiles = page.locator('#motions button')
  const canvas = page.locator('#orb canvas.fj-dots')
  const frame = () => canvas.evaluate(el => el.toDataURL())
  const frames = new Set()
  await expect(tiles).toHaveCount(9)
  for (const tile of await tiles.all()) {
    await tile.click()
    const name = await tile.getAttribute('aria-label')
    await expect(page.locator('#status')).toHaveText(name)
    await expect(page.locator('#snippet')).toContainText('state="' + name.toLowerCase() + '"')
    frames.add(await frame())
  }
  expect(frames.size).toBe(9)
  const frozen = await frame()
  await page.waitForTimeout(120)
  expect(await frame() === frozen).toBe(true)
  await page.locator('#mode').click()
  await expect.poll(async () => await frame() !== frozen).toBe(true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const start = await frame()
  await expect.poll(async () => await frame() !== start).toBe(true)
  await page.locator('#settings label').filter({hasText:'Aurora'}).click()
  await expect(canvas).toHaveCount(0)
  await tiles.first().click()
  await expect(canvas).toHaveCount(1)
})

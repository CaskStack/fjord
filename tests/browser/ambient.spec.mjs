import { expect, test } from '@playwright/test'

const colors = ['#0a1339', '#304694', '#2ce0ce', '#8456ff', '#caeffa']

// Mount on a blank page and keep the handle on window for later steps.
async function mount(page, options, spacer = 0) {
  await page.goto('/packages/css/style.css')
  return page.evaluate(async ([options, spacer]) => {
    const { mountAmbient } = await import('/packages/orbs/dist/ambient.js')
    document.body.innerHTML = ''
    document.body.style.cssText = 'margin:0;min-height:' + (spacer + 400) + 'px'
    const host = document.createElement('div')
    host.style.cssText = 'position:relative;width:240px;height:160px'
    document.body.append(host)
    window.ambient = mountAmbient(host, options)
    if (!window.ambient.active) throw new Error('WebGL2 was unavailable')
    window.sample = () => {
      window.ambient.redraw()
      const canvas = host.querySelector('canvas')
      const gl = canvas.getContext('webgl2')
      const pixels = new Uint8Array(canvas.width * canvas.height * 4)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const seen = new Set()
      let lit = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3]) lit++
        seen.add(pixels[i] >> 2 << 16 | pixels[i + 1] >> 2 << 8 | pixels[i + 2] >> 2)
      }
      return { lit, colors: seen.size, total: pixels.length / 4, hash: pixels.reduce((a, b, i) => (a + b * (i % 251 + 1)) % 1e9, 0) }
    }
    return window.ambient.status
  }, [options, spacer])
}

const frames = page => page.evaluate(() => window.ambient.frames)
const status = page => page.evaluate(() => window.ambient.status)

test('each ambient shader draws varied, non-blank pixels', async ({ page }) => {
  expect(await mount(page, { shader: 'mesh', colors })).toBe('running')
  const results = {}
  for (const shader of ['mesh', 'grain', 'fluted']) {
    results[shader] = await page.evaluate(shader => {
      window.ambient.update({ shader })
      return window.sample()
    }, shader)
  }
  for (const shader of ['mesh', 'fluted']) {
    expect(results[shader].lit, shader).toBe(results[shader].total)
    expect(results[shader].colors, shader).toBeGreaterThan(20)
  }
  // Grain is a translucent overlay: most pixels carry some grain.
  expect(results.grain.lit).toBeGreaterThan(results.grain.total * .5)
  expect(results.grain.colors).toBeGreaterThan(2)
  expect(new Set(Object.values(results).map(r => r.hash)).size).toBe(3)
  const cleaned = await page.evaluate(() => {
    const host = document.querySelector('div')
    window.ambient.destroy()
    return [window.ambient.active, host.querySelector('canvas'), host.dataset.ambient ?? null]
  })
  expect(cleaned).toEqual([false, null, null])
})

test('ambient shader pauses offscreen and in a hidden tab, then resumes', async ({ page }) => {
  await mount(page, { shader: 'fluted', colors }, 3000)
  await expect.poll(() => frames(page)).toBeGreaterThan(3)
  await page.evaluate(() => scrollTo(0, 2500))
  await expect.poll(() => status(page)).toBe('paused')
  const parked = await frames(page)
  await page.waitForTimeout(400)
  expect(await frames(page)).toBe(parked)
  await page.evaluate(() => scrollTo(0, 0))
  await expect.poll(() => status(page)).toBe('running')
  await expect.poll(() => frames(page)).toBeGreaterThan(parked + 3)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(await status(page)).toBe('paused')
  const hidden = await frames(page)
  await page.waitForTimeout(300)
  expect(await frames(page)).toBe(hidden)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => frames(page)).toBeGreaterThan(hidden)
})

test('reduced motion holds one still frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await mount(page, { shader: 'mesh', colors })).toBe('static')
  const first = await frames(page)
  const before = await page.evaluate(() => window.sample())
  await page.waitForTimeout(400)
  expect(await frames(page)).toBe(first + 1)
  const after = await page.evaluate(() => window.sample())
  expect(after.hash).toBe(before.hash)
  expect(after.colors).toBeGreaterThan(20)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => status(page)).toBe('running')
})

test('data-fjord-motion on any ancestor stops and restores the drift', async ({ page }) => {
  await mount(page, { shader: 'grain', colors })
  await expect.poll(() => frames(page)).toBeGreaterThan(2)
  for (const [target, value] of [['html', 'none'], ['body', 'reduced']]) {
    await page.evaluate(([target, value]) => document.querySelector(target).setAttribute('data-fjord-motion', value), [target, value])
    await expect.poll(() => status(page)).toBe('static')
    const held = await frames(page)
    const before = await page.evaluate(() => window.sample().hash)
    await page.waitForTimeout(300)
    expect(await frames(page)).toBe(held + 1)
    expect(await page.evaluate(() => window.sample().hash)).toBe(before)
    await page.evaluate(target => document.querySelector(target).removeAttribute('data-fjord-motion'), target)
    await expect.poll(() => status(page)).toBe('running')
  }
})

test('without WebGL2 the element keeps a CSS gradient', async ({ page }) => {
  await page.goto('/dist/docs/index.html#AmbientBackground')
  await expect(page.getByRole('heading', { name: 'AmbientBackground', exact: true })).toBeVisible()
  const result = await page.evaluate(async () => {
    const { mountAmbient } = await import('/packages/orbs/dist/ambient.js')
    const host = document.createElement('div')
    host.className = 'fj-ambient'
    document.querySelector('main').append(host)
    const original = HTMLCanvasElement.prototype.getContext
    try {
      HTMLCanvasElement.prototype.getContext = () => null
      const handle = mountAmbient(host, { shader: 'mesh', colors: ['#000', 'red', 'lime'] })
      const style = getComputedStyle(host)
      return [handle.active, handle.status, host.childElementCount, style.backgroundImage.includes('radial-gradient'),
        style.pointerEvents, style.position]
    } finally {
      HTMLCanvasElement.prototype.getContext = original
    }
  })
  expect(result).toEqual([false, 'fallback', 0, true, 'none', 'absolute'])
})

test('the glass designer paints its sky with each ambient shader', async ({ page }) => {
  await page.goto('/dist/docs/index.html#glass-designer')
  const designer = page.getByRole('region', { name: 'Glass settings' })
  const scene = designer.locator('.fgd-scene')
  const sky = scene.locator('.fj-ambient')
  await expect(sky).toHaveCount(0)
  for (const [label, shader] of [['Mesh gradient', 'mesh'], ['Film grain', 'grain'], ['Fluted glass', 'fluted']]) {
    await designer.getByLabel('Sky shader').selectOption({ label })
    await expect(sky).toHaveAttribute('data-shader', shader)
    await expect(sky).toHaveAttribute('data-ambient', 'running')
    await expect(sky).toHaveAttribute('aria-hidden', 'true')
    await expect(sky).toHaveCSS('pointer-events', 'none')
    await expect(sky.locator('canvas')).toHaveCount(1)
  }
  await designer.getByRole('button', { name: 'Next scene' }).click()
  await expect(sky).toHaveCSS('--fj-ambient-1', '#190d48')
  await scene.getByRole('button', { name: 'Previous scene' }).click()
  await designer.getByLabel('Preview mode').selectOption('light')
  await expect(sky).toHaveCSS('--fj-ambient-1', '#e4fbff')
  await designer.getByLabel('Preview mode').selectOption('dark')
  await designer.getByLabel('Motion').selectOption('none')
  await expect(sky).toHaveAttribute('data-ambient', 'static')
  await designer.getByLabel('Motion').selectOption('liquid')
  await expect(sky).toHaveAttribute('data-ambient', 'running')
  await designer.getByRole('button', { name: 'Solid' }).click()
  await expect(sky).toHaveAttribute('data-ambient', 'static')
  await designer.getByRole('button', { name: 'Reset glass' }).click()
  await expect(sky).toHaveCount(0)
})

test('forced colors and the contrast preset stop drawing and hide the canvas', async ({ page }) => {
  await mount(page, { shader: 'mesh', colors })
  await page.emulateMedia({ forcedColors: 'active' })
  await expect.poll(() => status(page)).toBe('fallback')
  expect(await page.evaluate(() => document.querySelector('canvas').hidden)).toBe(true)
  const held = await frames(page)
  await page.waitForTimeout(300)
  expect(await frames(page)).toBe(held)
  await page.emulateMedia({ forcedColors: 'none' })
  await expect.poll(() => status(page)).toBe('running')
  await page.evaluate(() => document.body.setAttribute('data-fjord-preset', 'contrast'))
  await expect.poll(() => status(page)).toBe('fallback')
  await page.evaluate(() => document.body.removeAttribute('data-fjord-preset'))
  await expect.poll(() => status(page)).toBe('running')
})

test('the CSS fallback, fluted ridges included, gives way to forced colors and contrast', async ({ page }) => {
  await page.goto('/dist/docs/index.html#AmbientBackground')
  await expect(page.getByRole('heading', { name: 'AmbientBackground', exact: true })).toBeVisible()
  const image = () => page.evaluate(() => {
    let host = document.querySelector('#fluted-probe')
    if (!host) {
      host = document.createElement('div')
      host.id = 'fluted-probe'
      host.className = 'fj-ambient'
      host.dataset.shader = 'fluted'
      host.dataset.ambient = 'fallback'
      for (let i = 1; i <= 5; i++) host.style.setProperty('--fj-ambient-' + i, '#123')
      document.querySelector('main').append(host)
    }
    return getComputedStyle(host).backgroundImage
  })
  expect(await image()).toContain('repeating-linear-gradient')
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await image()).toBe('none')
  await page.emulateMedia({ forcedColors: 'none', contrast: 'more' })
  expect(await image()).toBe('none')
  await page.emulateMedia({ contrast: 'no-preference' })
  expect(await image()).toContain('repeating-linear-gradient')
  await page.evaluate(() => document.querySelector('main').setAttribute('data-fjord-preset', 'contrast'))
  expect(await image()).toBe('none')
})

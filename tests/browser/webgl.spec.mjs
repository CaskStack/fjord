import { expect, test } from '@playwright/test'

test('WebGL orb renders three distinct materials and preserves status after cleanup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/packages/css/style.css')
  const result = await page.evaluate(async () => {
    const { mountOrb } = await import('/packages/orbs/dist/index.js')
    const { mountWebGLOrb } = await import('/packages/orbs/dist/webgl.js')
    const orb = mountOrb(document.body, { state: 'thinking' })
    orb.element.style.cssText = 'display:block;width:90px;height:90px;position:relative'
    const handle = mountWebGLOrb(orb.element)
    if (!handle.active) throw new Error('WebGL was unavailable')
    const canvas = orb.element.querySelector('canvas')
    const gl = canvas.getContext('webgl2')
    const pixels = new Set()
    for (const appearance of ['aurora', 'glacier', 'plasma']) {
      orb.update({ appearance })
      await Promise.resolve()
      const pixel = new Uint8Array(4)
      gl.readPixels(45, 45, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      pixels.add(pixel.join(','))
    }
    canvas.dispatchEvent(new Event('webglcontextlost'))
    handle.destroy()
    orb.update({ state: 'success' })
    return [pixels.size, handle.active, canvas.isConnected, orb.element.textContent]
  })
  expect(result).toEqual([3, false, false, 'Completed'])
})

test('WebGL orb falls back to CSS without a graphics context', async ({ page }) => {
  await page.goto('/packages/css/style.css')
  const result = await page.evaluate(async () => {
    const { mountWebGLOrb } = await import('/packages/orbs/dist/webgl.js')
    const element = document.createElement('span')
    const original = HTMLCanvasElement.prototype.getContext
    try {
      HTMLCanvasElement.prototype.getContext = () => null
      const handle = mountWebGLOrb(element)
      return [handle.active, element.childElementCount]
    } finally {
      HTMLCanvasElement.prototype.getContext = original
    }
  })
  expect(result).toEqual([false, 0])
})

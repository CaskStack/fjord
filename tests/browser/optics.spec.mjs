import {test, expect} from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.evaluate(async ()=>{
    window.glass = await import('/packages/glass/dist/index.js')
    document.body.innerHTML = `<main data-fjord-material="solid">
      <section><button style="width:200px;height:60px;border-radius:30px">Preview</button></section>
      </main><aside data-fjord-material="frosted"></aside>`
    window.host = document.querySelector('button')
    window.group = document.querySelector('section')
  })
})

test('SVG optics follow nested materials, inline overrides, movement and cleanup', async ({page})=>{
  const lens = () => page.evaluate(()=>host.style.getPropertyValue('--fj-lens'))
  const scale = () => page.evaluate(()=>Number(document.querySelector('feDisplacementMap').getAttribute('scale')))
  await page.evaluate(()=>{ window.ui = glass.mountLiquidGlass(host) })
  await expect.poll(lens).toBe('')
  await page.evaluate(()=>{ group.dataset.fjordMaterial = 'glass' })
  await expect.poll(lens).toContain('fj-liquid-')
  const full = await scale()
  expect(full).toBeGreaterThan(0)
  await page.evaluate(()=>{
    group.removeAttribute('data-fjord-material')
    document.querySelector('aside').append(group)
  })
  await expect.poll(scale).toBeCloseTo(full*.4)
  await page.evaluate(()=>group.style.setProperty('--fj-glass-refraction','.25'))
  await expect.poll(scale).toBeCloseTo(full*.25)
  await page.locator('button').hover()
  const gleam = () => page.evaluate(()=>host.style.getPropertyValue('--fj-gleam'))
  await expect.poll(gleam).toContain('%')
  await page.evaluate(()=>{ group.dataset.fjordMotion = 'none' })
  await expect.poll(gleam).toBe('')
  await page.evaluate(()=>group.style.setProperty('--fj-glass-refraction','0'))
  await expect.poll(lens).toBe('')
  await page.evaluate(()=>{ ui.destroy(); group.style.removeProperty('--fj-glass-refraction') })
  await expect(page.locator('filter')).toHaveCount(0)
  expect(await lens()).toBe('')
})

test('WebGL optics pause and resume with material and contrast changes without duplicate canvases', async ({page})=>{
  const layer = page.locator('button canvas')
  await page.evaluate(()=>{
    const scene = document.createElement('canvas')
    window.ui = glass.mountGlassControl(host,scene)
    window.uniform = name => {
      const gl = host.querySelector('canvas').getContext('webgl2')
      const program = gl.getParameter(gl.CURRENT_PROGRAM)
      return gl.getUniform(program,gl.getUniformLocation(program,name))
    }
  })
  expect(await page.evaluate(()=>ui.active)).toBe(false)
  await expect(layer).toHaveCount(0)
  await page.evaluate(()=>{ group.dataset.fjordMaterial = 'elevated' })
  await expect(layer).toHaveCount(1)
  expect(await page.evaluate(()=>uniform('strength'))).toBeCloseTo(.75)
  await page.evaluate(()=>{
    group.style.setProperty('--fj-glass-highlight','.35')
    group.style.setProperty('--fj-glass-refraction','-1')
  })
  await expect.poll(()=>page.evaluate(()=>uniform('intensity'))).toBeCloseTo(.35)
  expect(await page.evaluate(()=>uniform('strength'))).toBe(0)
  await page.evaluate(()=>{ group.dataset.fjordMaterial = 'solid' })
  await expect(layer).toHaveCount(0)
  expect(await page.evaluate(()=>host.style.position)).toBe('')
  await page.evaluate(()=>{ group.dataset.fjordMaterial = 'crystal' })
  await expect(layer).toHaveCount(1)
  await page.emulateMedia({forcedColors:'active'})
  await expect(layer).toHaveCount(0)
  await page.emulateMedia({forcedColors:'none'})
  await expect(layer).toHaveCount(1)
  await page.evaluate(()=>{ ui.destroy(); group.dataset.fjordMaterial = 'glass' })
  await expect(layer).toHaveCount(0)
  expect(await page.evaluate(()=>ui.active)).toBe(false)
})

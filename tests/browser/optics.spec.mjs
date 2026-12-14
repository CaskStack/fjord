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

test('dispersion reuses the SVG bevel and drops extra passes for panels and reduced motion', async ({page})=>{
  const rays = page.locator('feDisplacementMap')
  await page.evaluate(()=>{
    group.dataset.fjordMaterial = 'glass'
    window.ui = glass.mountLiquidGlass(host)
  })
  await expect(page.locator('feImage')).toHaveAttribute('href', /^data:image/)
  const image = await page.locator('feImage').getAttribute('href')
  const original = Number(await rays.getAttribute('scale'))
  await page.evaluate(()=>{
    group.style.setProperty('--fj-glass-depth','1')
    group.style.setProperty('--fj-glass-dispersion','1')
  })
  await expect(rays).toHaveCount(3)
  const [red,green,blue] = await rays.evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('scale'))))
  expect(green).toBeCloseTo(original*1.5)
  expect(red-green).toBeCloseTo(4)
  expect(green-blue).toBeCloseTo(4)
  expect(await page.locator('feImage').getAttribute('href')).toBe(image)
  await page.evaluate(()=>{ host.style.height = '350px' })
  await expect(rays).toHaveCount(1)
  await page.evaluate(()=>{ host.style.height = '60px' })
  await expect(rays).toHaveCount(3)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(rays).toHaveCount(1)
  await expect(page.locator('feImage')).not.toHaveAttribute('href', /^data:/)
  await page.evaluate(()=>ui.destroy())
  await expect(rays).toHaveCount(0)
})

test('WebGL depth shifts rim samples and dispersion separates their colors without tinting the center', async ({page})=>{
  const [shallow,deep,split,center] = await page.evaluate(()=>{
    group.dataset.fjordMaterial = 'glass'
    const scene = document.createElement('canvas')
    scene.width = 200
    scene.height = 60
    const ctx = scene.getContext('2d')
    for(let x=0;x<200;x++){
      ctx.fillStyle = 'rgb('+[x,x,x].join(',')+')'
      ctx.fillRect(x,0,1,60)
    }
    const lens = glass.mountGlassControl(host,scene,{highlight:0})
    const gl = host.querySelector('canvas').getContext('webgl2')
    function sample(depth, dispersion, x) {
      group.style.setProperty('--fj-glass-depth',depth)
      group.style.setProperty('--fj-glass-dispersion',dispersion)
      lens.refresh()
      const pixel = new Uint8Array(4)
      gl.readPixels(x,gl.drawingBufferHeight/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return [...pixel].slice(0,3)
    }
    const result = [sample(0,0,2),sample(1,0,2),sample(1,1,2),sample(1,1,gl.drawingBufferWidth/2)]
    lens.destroy()
    return result
  })
  expect(deep[1]).toBeGreaterThan(shallow[1])
  expect(new Set(deep).size).toBe(1)
  expect(split[0]).toBeGreaterThan(split[1])
  expect(split[1]).toBeGreaterThan(split[2])
  expect(new Set(center).size).toBe(1)
})

test('thumbs share a spherical map but have independent filters and cleanup',async ({page})=>{
  await page.evaluate(()=>{
    group.dataset.fjordMaterial = 'glass'
    group.innerHTML = '<input type="checkbox" role="switch" class="fj-liquid"><input type="range" class="fj-liquid">'
    window.controls = [...group.children].map(el=>glass.mountLiquidGlass(el))
  })
  const fields = () => page.evaluate(()=>[...group.children].map(el=>{
    const url = el.style.getPropertyValue('--fj-orb-lens')
    const filter = url && document.getElementById(url.slice(6,-2))
    return filter ? [url,filter.querySelector('feImage').getAttribute('href'),
      Number(filter.querySelector('feDisplacementMap').getAttribute('scale'))] : []
  }))
  await expect.poll(async ()=>(await fields()).map(f=>f.length)).toEqual([3,3])
  const [toggle,slider] = await fields()
  expect(toggle[0]).not.toBe(slider[0])
  expect(toggle[1]).toContain('data:image/')
  expect(toggle[1]).toBe(slider[1])
  expect(toggle[2]).toBeGreaterThan(0)
  await page.evaluate(()=>group.style.setProperty('--fj-glass-refraction','.5'))
  await expect.poll(async ()=>(await fields())[0][2]).toBeCloseTo(toggle[2]/2)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(fields).toEqual([[],[]])
  await page.evaluate(()=>controls.forEach(control=>control.destroy()))
  await expect(page.locator('feDisplacementMap')).toHaveCount(0)
})

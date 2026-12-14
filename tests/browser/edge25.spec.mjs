import {test,expect} from '@playwright/test'

test('designer previews and exports edge width without exporting the grid',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/dist/docs/index.html#glass-designer')
  const grid = page.getByRole('checkbox',{name:'Show refraction grid'})
  const width = page.getByRole('slider',{name:'Edge width'})
  const code = page.locator('.fgd pre')
  const before = await code.textContent()
  await grid.check()
  await expect(page.locator('.fgd-grid')).toHaveCSS('pointer-events','none')
  expect(await code.textContent()).toBe(before)
  await width.press('Home')
  await expect(code).toContainText('--fj-glass-bevel: 0.08;')
  await width.press('End')
  await expect(code).toContainText('--fj-glass-bevel: 0.45;')
  await page.getByRole('button',{name:'Reset glass'}).click()
  await expect(grid).not.toBeChecked()
  await expect(width).toHaveValue('32')
  await expect(code).not.toContainText('--fj-glass-bevel')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

async function scene(page) {
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><link rel="stylesheet" href="/packages/css/style.css">
    <main data-fjord-material="glass"><button style="width:200px;height:60px;border:0;padding:0;border-radius:0 30px 0 0">Save</button></main>`)
  await page.evaluate(async ()=>{
    window.glass = await import('/packages/glass/dist/index.js')
    window.host = document.querySelector('button')
  })
}

test('SVG bends the chosen shoulder and tracks a single changing corner',async ({page})=>{
  await scene(page)
  await page.evaluate(()=>{ window.lens=glass.mountLiquidGlass(host) })
  const image = page.locator('feImage')
  await expect(image).toHaveAttribute('href',/^data:/)
  const sample = (width)=>page.evaluate(async width=>{
    host.style.setProperty('--fj-glass-bevel',width)
    await new Promise(requestAnimationFrame)
    const img = new Image()
    img.src = document.querySelector('feImage').getAttribute('href')
    await img.decode()
    const c = document.createElement('canvas').getContext('2d')
    c.drawImage(img,0,0)
    return [[10,30],[100,30],[4,10],[195,10],[195,49]].map(([x,y])=>[...c.getImageData(x,y,1,1).data].slice(0,2))
  },width)
  const thin = await sample(.08), wide = await sample(.45)
  expect(thin[0]).toEqual([128,128])
  expect(wide[0][0]).toBeGreaterThan(128)
  expect(wide[1]).toEqual([128,128])
  expect(wide[2][1]).toBe(128)
  expect(wide[3][1]).toBeGreaterThan(128)
  expect(wide[4][1]).toBe(128)
  const before = await image.getAttribute('href')
  await page.evaluate(()=>host.style.borderBottomRightRadius='30px')
  await expect.poll(async()=>await image.getAttribute('href')!==before).toBe(true)
  expect((await sample(.45))[4][1]).toBeLessThan(128)
  await page.evaluate(()=>lens.destroy())
})

test('WebGL keeps center samples and light direction stable during a press',async ({page})=>{
  await scene(page)
  const values = await page.evaluate(()=>{
    const source = document.createElement('canvas')
    source.width=200
    source.height=60
    const ctx = source.getContext('2d')
    for(let x=0;x<200;x++){
      ctx.fillStyle='rgb('+x+',0,0)'
      ctx.fillRect(x,0,1,60)
    }
    window.lens=glass.mountGlassControl(host,source)
    const gl = host.querySelector('canvas').getContext('webgl2')
    window.read = name=>{
      const program=gl.getParameter(gl.CURRENT_PROGRAM)
      return gl.getUniform(program,gl.getUniformLocation(program,name))
    }
    const pixel = x=>{
      const rgba=new Uint8Array(4)
      gl.readPixels(x,30,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      return rgba[0]
    }
    const sample = value=>{
      host.style.setProperty('--fj-glass-bevel',value)
      lens.refresh()
      return [pixel(10),pixel(100),read('shoulder')[0]]
    }
    return [sample(.08),sample(.45),[...read('radii')],read('intensity')]
  })
  const [thin,wide,radii,light]=values
  expect(thin[0]).toBeCloseTo(10,0)
  expect(wide[0]).toBeGreaterThan(thin[0]+2)
  expect(wide[1]).toBe(thin[1])
  expect(wide[2]).toBeCloseTo(22/60)
  expect(radii).toEqual([0,.5,0,0])
  expect(light).toBeCloseTo(.12)
  await page.locator('button').hover({position:{x:150,y:20}})
  const direction = ()=>page.evaluate(()=>[...read('light')])
  const initial = await direction()
  expect(initial[0]).toBeGreaterThan(0)
  await page.mouse.down()
  await expect.poll(()=>page.evaluate(()=>read('strength'))).toBeGreaterThan(1)
  expect(await direction()).toEqual(initial)
  await page.mouse.up()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(direction).toEqual([-.75,expect.closeTo(.85)])
  await page.evaluate(()=>lens.destroy())
})

test('only the broad shadow responds to lateral pull and returns at rest',async ({page})=>{
  await scene(page)
  await page.evaluate(()=>{ window.ui=glass.mountLiquidGlass(host) })
  const button=page.locator('button')
  const box=await button.boundingBox()
  const shadows=()=>button.evaluate(el=>getComputedStyle(el).boxShadow.split(/, (?=rgba?\()/).filter(layer=>!layer.includes('inset')).join(', ').match(/-?[\d.]+px/g).map(parseFloat))
  const x=box.x+100,y=box.y+30
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+65,y)
  await expect.poll(async()=>(await shadows())[4]).toBeLessThan(0)
  await expect.poll(async()=>(await shadows()).slice(0,4)).toEqual([0,2,3,-1])
  await page.mouse.move(x-65,y)
  await expect.poll(async()=>(await shadows())[4]).toBeGreaterThan(2)
  await page.mouse.up()
  await expect(button).not.toHaveAttribute('data-fj-pulling')
  expect(await button.evaluate(el=>el.style.getPropertyValue('--fj-cast-x'))).toBe('')
})

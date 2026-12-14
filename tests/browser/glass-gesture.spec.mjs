import { test, expect } from '@playwright/test'

test.beforeEach(async ({page}) => {
  await page.goto('/dist/docs/index.html#glass-designer')
  await page.emulateMedia({reducedMotion:'no-preference'})
})

test('a switch follows the drag and commits only after crossing the midpoint', async ({page}) => {
  const toggle = page.locator('.fgd-scene [role=switch]')
  await toggle.scrollIntoViewIfNeeded()
  const {x,y,width,height} = await toggle.boundingBox()
  const drag = async (from,to) => {
    await page.mouse.move(x+from,y+height/2)
    await page.mouse.down()
    await page.mouse.move(x+to,y+height/2,{steps:4})
  }
  await drag(width-15,width-21)
  const position = () => toggle.evaluate(el=>el.style.getPropertyValue('--fj-drag'))
  expect(Number(await position())).toBeCloseTo(.75)
  await page.mouse.up()
  await expect(toggle).toBeChecked()
  await drag(width-15,12)
  expect(await position()).toBe('0')
  await page.mouse.up()
  await expect(toggle).not.toBeChecked()
  await toggle.evaluate(el=>el.dir='rtl')
  await drag(width-15,12)
  expect(await position()).toBe('1')
  await page.mouse.up()
  await expect(toggle).toBeChecked()
  await expect.poll(()=>toggle.evaluate(el=>el.style.getPropertyValue('--fj-lift'))).toBe('')
  await toggle.press('Space')
  await expect(toggle).not.toBeChecked()
})

test('range thumb stretches with speed and releases without a persistent animation', async ({page}) => {
  const slider = page.locator('.fgd-scene input[type=range]')
  await slider.scrollIntoViewIfNeeded()
  const {x,y,width,height} = await slider.boundingBox()
  const read = prop=>slider.evaluate((el,p)=>el.style.getPropertyValue(p),prop)
  await page.mouse.move(x+width*.45,y+height/2)
  await page.mouse.down()
  await expect.poll(()=>read('--fj-lift')).toBe('1')
  await page.mouse.move(x+width*.8,y+height/2)
  await expect.poll(async()=>Number(await read('--fj-stretch'))).toBeGreaterThan(0)
  expect(await read('--fj-fill')).toContain('calc')
  await page.mouse.up()
  await expect.poll(()=>read('--fj-lift')).toBe('')
  expect(await read('--fj-stretch')).toBe('')
  expect(await read('--fj-fill')).toBe('')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.mouse.down()
  expect(await read('--fj-lift')).toBe('')
  await page.mouse.up()
})

test('changing refractive index rebuilds the field and exports an optical ratio', async ({page}) => {
  const index = page.getByRole('slider',{name:'Refractive index'})
  const map = page.locator('feImage[href]').first()
  await expect(map).toHaveAttribute('href',/^data:/)
  const before = await map.getAttribute('href')
  await index.press('Home')
  await expect(page.locator('.fgd pre')).toContainText('--fj-glass-ior: 1;')
  await expect.poll(async()=>await map.getAttribute('href') !== before).toBe(true)
  await index.press('End')
  await expect(page.locator('.fgd pre')).toContainText('--fj-glass-ior: 1.75;')
})

test('touch cancellation rolls back while a completed swipe commits once', async ({page}) => {
  const toggle = page.locator('.fgd-scene [role=switch]')
  await toggle.scrollIntoViewIfNeeded()
  await toggle.evaluate(el=>{
    window.changes = 0
    el.addEventListener('change',()=>window.changes++)
  })
  const session = await page.context().newCDPSession(page)
  const {x,y,height,width} = await toggle.boundingBox()
  const touch = (type,offset)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:offset===undefined ? [] : [{x:x+offset,y:y+height/2}]
  })
  for(const end of ['touchCancel','touchEnd']) {
    await touch('touchStart',width-14)
    await touch('touchMove',12)
    await expect.poll(()=>toggle.evaluate(el=>el.style.getPropertyValue('--fj-drag'))).toBe('0')
    await touch(end)
    await expect(toggle).toBeChecked({checked:end==='touchCancel'})
  }
  expect(await page.evaluate(()=>window.changes)).toBe(1)
})

test('cast shadow separates from the contact shadow and closes on press', async ({page})=>{
  const button = page.getByRole('button',{name:'Next scene',exact:true})
  const offset = () => button.evaluate(el=>{
    const shadow = getComputedStyle(el).boxShadow.split(/, (?=rgba?\()/).filter(layer=>!layer.includes('inset')).join(', ')
    const lengths = shadow.match(/-?[\d.]+px/g)
    return lengths?.length===8 ? parseFloat(lengths[5]) : -1
  })
  const height = page.getByRole('slider',{name:'Shadow height'})
  await height.press('End')
  await expect(page.locator('.fgd pre')).toContainText('--fj-glass-elevation: 2;')
  await button.hover()
  await expect.poll(offset).toBeGreaterThan(19)
  await page.mouse.down()
  await expect.poll(offset).toBeCloseTo(6.84,1)
  await page.mouse.up()
  await height.press('Home')
  await expect.poll(offset).toBe(0)
  await page.locator('.fgd-presets').getByText('Solid').click()
  await expect(button).toHaveCSS('box-shadow','none')
})

test('button follows the pull, changes refraction, rebounds and settles', async ({page})=>{
  const button = page.getByRole('button',{name:'Next scene',exact:true})
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  const x = box.x + box.width/2, y = box.y + box.height/2
  const bend = () => button.evaluate(el=>{
    const id = el.style.getPropertyValue('--fj-lens').split('#')[1].split('"')[0]
    return Number(document.getElementById(id).querySelector('feDisplacementMap').getAttribute('scale'))
  })
  await expect.poll(bend).toBeGreaterThan(0)
  const start = await bend()
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+65,y+8)
  const pull = ()=>button.evaluate(el=>parseFloat(getComputedStyle(el).translate))
  await expect.poll(pull).toBeGreaterThan(6)
  await expect.poll(bend).toBeGreaterThan(start*1.1)
  await page.mouse.move(x-60,y-5)
  await expect.poll(pull).toBeLessThan(-6)
  await page.mouse.up()
  await expect(page.locator('.fgd-sky')).toContainText('Blue hour')
  await expect(button).not.toHaveAttribute('data-fj-pulling')
  expect(await bend()).toBe(start)
  await page.getByRole('slider',{name:'Elasticity'}).press('Home')
  await button.hover()
  await page.mouse.down()
  await expect(button).not.toHaveAttribute('data-fj-pulling')
  await page.mouse.up()
})

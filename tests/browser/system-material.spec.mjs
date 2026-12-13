import {test, expect} from '@playwright/test'

test.beforeEach(async ({page}) => {
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><html data-fjord-mode="light">
    <link rel="stylesheet" href="/packages/css/style.css">
    <main data-fjord-material="glass">
      <section class="fj-card">
        <button class="fj-button">Send</button>
        <input class="fj-input" aria-label="Subject" aria-invalid="true">
        <button class="fj-button" data-variant="secondary">Cancel</button>
        <button class="fj-button" disabled>Undo</button>
        <button class="fj-liquid">Preview</button>
        <input type="checkbox" role="switch" class="fj-liquid" aria-label="Schedule">
      </section>
    </main>
    <aside><button class="fj-button">Help</button><button class="fj-liquid" data-fjord-glass="clear">More</button></aside>
  </html>`)
})

const setMaterial = (target, value) => target.evaluate((el, name) => {
  if (name) el.dataset.fjordMaterial = name
  else delete el.dataset.fjordMaterial
}, value)

// Read alpha regardless of whether the browser serializes a tint as rgba() or color().
const alpha = target => target.evaluate(el => {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = getComputedStyle(el).backgroundColor
  ctx.fillRect(0,0,1,1)
  return ctx.getImageData(0,0,1,1).data[3]
})

test('materials resolve at the nearest scope, switch in place and leave legacy siblings alone', async ({page}) => {
  const main = page.locator('main')
  const card = main.locator('.fj-card')
  const input = main.getByRole('textbox')
  const secondary = main.getByRole('button',{name:'Cancel'})
  const preview = main.getByRole('button',{name:'Preview'})
  await input.fill('Release notes')
  for (const [name, filter] of [
    ['crystal', /blur\(2px\)/], ['glass', /blur\(6px\)/],
    ['frosted', /blur\(16px\)/], ['elevated', /blur\(24px\)/], ['solid', 'none'],
  ]) {
    await setMaterial(main, name)
    for (const surface of [card,input,secondary,preview]) {
      await expect(surface).toHaveCSS('backdrop-filter',filter)
    }
    await expect(page.getByRole('button',{name:'Help'})).toHaveCSS('backdrop-filter','none')
    await expect(page.getByRole('button',{name:'More'})).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  }
  expect(await alpha(card)).toBe(255)
  await setMaterial(card,'glass')
  await setMaterial(input,'crystal')
  await expect(preview).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await expect(input).toHaveCSS('backdrop-filter', /blur\(2px\)/)
  expect(await alpha(card)).toBeLessThan(255)
  await setMaterial(input,null)
  await expect(input).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await setMaterial(card,null)
  await expect(input).toHaveCSS('backdrop-filter','none')
  await expect(input).toHaveValue('Release notes')
  await expect(input).toBeFocused()
})

test('material lighting preserves primary, invalid, disabled, focus and checked states', async ({page}) => {
  const primary = page.getByRole('button',{name:'Send'})
  const field = page.getByRole('textbox')
  const toggle = page.getByRole('switch')
  await page.keyboard.press('Tab')
  await expect(primary).toBeFocused()
  await expect(primary).toHaveCSS('outline-style','solid')
  await expect(page.getByRole('button',{name:'Undo'})).toHaveCSS('cursor','not-allowed')
  for (const [mode, danger, text] of [
    ['light','rgb(180, 35, 60)','rgb(255, 255, 255)'],
    ['dark','rgb(255, 157, 168)','rgb(6, 44, 38)'],
  ]) {
    await page.locator('html').evaluate((el,value)=>el.dataset.fjordMode=value,mode)
    await expect(field).toHaveCSS('border-top-color',danger)
    await expect(primary).toHaveCSS('color',text)
    await toggle.press('Space')
    await expect(toggle).toBeChecked()
    await expect(toggle).toHaveCSS('background-color','rgb(0, 136, 100)')
    await toggle.press('Space')
    await expect(toggle).not.toBeChecked()
  }
})

test('contrast and transparency preferences override scoped glass', async ({page}) => {
  const main = page.locator('main')
  const surfaces = [main.locator('.fj-card'), main.getByRole('textbox'), main.getByRole('button',{name:'Preview'})]
  async function checkOpaque() {
    for (const el of surfaces) {
      await expect(el).toHaveCSS('backdrop-filter','none')
      expect(await alpha(el)).toBe(255)
    }
  }
  await main.evaluate(el=>el.dataset.fjordPreset='contrast')
  await checkOpaque()
  await main.evaluate(el=>delete el.dataset.fjordPreset)
  await expect(surfaces[0]).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]})
  await checkOpaque()
  await session.send('Emulation.setEmulatedMedia',{features:[]})
  await expect(surfaces[0]).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await page.emulateMedia({forcedColors:'active'})
  await checkOpaque()
})

test('motion presets respond to local and system preferences', async ({page}) => {
  const main = page.locator('main')
  const setMotion = name=>main.evaluate((el,value)=>el.dataset.fjordMotion=value,name)
  const motion = ()=>main.getByRole('button',{name:'Cancel'}).evaluate(el=>{
    const style = getComputedStyle(el)
    return [style.transitionDuration, style.transitionTimingFunction]
  })
  await page.emulateMedia({reducedMotion:'no-preference'})
  await setMotion('soft')
  const soft = await motion()
  await setMotion('spring')
  expect(await motion()).not.toEqual(soft)
  await setMotion('none')
  expect((await motion())[0]).toBe('0s')
  await setMotion('spring')
  await page.emulateMedia({reducedMotion:'reduce'})
  expect((await motion())[0]).toBe('0s')
})

test('ambient backgrounds respect brand color, parent mode and high contrast', async ({page}) => {
  const main = page.locator('main')
  const images = await main.evaluate(el => ['aurora','glacier','midnight','arctic','fjord','sunset','brand'].map(name=>{
    el.dataset.fjordBackground = name
    return getComputedStyle(el).backgroundImage
  }))
  expect(images).not.toContain('none')
  expect(new Set(images).size).toBe(7)
  await page.locator('html').evaluate(el=>el.style.setProperty('--fj-brand','#ff00ee'))
  await expect(main).not.toHaveCSS('background-image',images.at(-1))
  await expect(main).toHaveCSS('background-color','rgb(241, 246, 249)')
  await page.locator('html').evaluate(el=>el.dataset.fjordMode='dark')
  await expect(main).toHaveCSS('background-color','rgb(9, 18, 30)')
  await main.evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(main).toHaveCSS('background-image','none')
  await main.evaluate(el=>delete el.dataset.fjordPreset)
  await expect(main).not.toHaveCSS('background-image','none')
  await page.emulateMedia({forcedColors:'active'})
  await expect(main).toHaveCSS('background-image','none')
})

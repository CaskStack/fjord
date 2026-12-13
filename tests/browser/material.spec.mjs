import {test, expect} from '@playwright/test'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {GlassButton} from '@caskstack/fjord-react'

test.beforeEach(async ({page}) => {
  await page.goto('/packages/css/style.css')
  const button = renderToStaticMarkup(h(GlassButton, {'data-fjord-glass':'frosted'}, 'Save'))
  await page.setContent(`<!doctype html><html data-fjord-preset="light">
    <link rel="stylesheet" href="/packages/css/style.css">
    <button class="fj-liquid">Default</button>
    <section data-fjord-glass="clear">
      <input class="fj-liquid" aria-label="Name">
      ${button}
    </section></html>`)
})

test('glass material scopes nest and overrides cascade across React and native controls', async ({page}) => {
  const input = page.getByRole('textbox')
  const button = page.getByRole('button',{name:'Save'})
  const sibling = page.getByRole('button',{name:'Default'})
  await expect(sibling).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await expect(input).toHaveCSS('backdrop-filter', /blur\(2px\)/)
  await expect(button).toHaveCSS('backdrop-filter', /blur\(16px\)/)
  await expect(button).toHaveCSS('background-color','rgba(255, 255, 255, 0.6)')
  await button.evaluate(el => { el.dataset.fjordGlass = 'default' })
  await expect(button).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await button.evaluate(el => { el.dataset.fjordGlass = 'frosted' })
  await page.locator('section').evaluate(el => {
    el.style.cssText = '--fj-glass-blur: 8px; --fj-glass-tint: #233344; --fj-glass-saturation: 80%; --fj-glass-rim: #445566'
  })
  for (const control of [input,button]) {
    await expect(control).toHaveCSS('background-color','rgb(35, 51, 68)')
    await expect(control).toHaveCSS('border-top-color','rgb(68, 85, 102)')
    await expect(control).toHaveCSS('backdrop-filter', /saturate\((0\.8|80%)\) blur\(8px\)/)
  }
  await expect(sibling).toHaveCSS('backdrop-filter', /blur\(6px\)/)
  await page.locator('section').evaluate(el => { el.dataset.fjordPreset = 'contrast' })
  await expect(button).toHaveCSS('background-color','rgb(255, 255, 255)')
  await expect(button).toHaveCSS('backdrop-filter','none')
  await page.emulateMedia({forcedColors:'active'})
  await expect(sibling).toHaveCSS('backdrop-filter','none')
})

test('material changes retain SVG refraction and release its blur on teardown', async ({page}) => {
  const button = page.getByRole('button',{name:'Default'})
  await button.evaluate(async el => {
    const {mountLiquidGlass} = await import('/packages/glass/dist/index.js')
    window.handle = mountLiquidGlass(el)
  })
  await expect(button).toHaveCSS('backdrop-filter', /fj-liquid-.*blur\(0\.45px\)/)
  await button.evaluate(el => { el.dataset.fjordGlass = 'clear' })
  await expect(button).toHaveCSS('backdrop-filter', /fj-liquid-.*blur\(2px\)/)
  await button.evaluate(el => { el.style.setProperty('--fj-glass-blur','4px') })
  await expect(button).toHaveCSS('backdrop-filter', /fj-liquid-.*blur\(4px\)/)
  await button.evaluate(el => {
    window.handle.destroy()
    el.style.removeProperty('--fj-glass-blur')
    delete el.dataset.fjordGlass
  })
  await expect(button).toHaveCSS('backdrop-filter', /^saturate\(.*\) blur\(6px\)$/)
})

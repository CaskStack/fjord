import { test, expect } from '@playwright/test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { AppShell, Sidebar, Card, Button, TextField, GlassSwitch } from '@caskstack/fjord-react'

// Use the distributable Studio's first stylesheet (the bundled Fjord package).
// Keep the fixture free of Studio overrides and OS-specific font metrics.
const studio = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8')
const css = studio.match(/<style>([\s\S]+?)<\/style>/)[1]
const fixture = renderToStaticMarkup(h(AppShell, {
  sidebar: h(Sidebar, null, h('span', null, 'Campaigns')),
}, h(Card, null,
  h(TextField, { label: 'Draft', error: 'Required' }),
  h(Button, { style: { width: '100%' } }, 'Save'),
  h(GlassSwitch, { defaultChecked: true, 'aria-label': 'Preview' }),
)))

// Baselines are intentionally independent of computed CSS values.
// Geometry is [left, top, width, height] at 1x, with a 16px root.
const layouts = {
  375: { rail: [0,0,375,45], card: [16,61,343,258] },
  1000: { rail: [0,0,241,318], card: [271,30,699,258] },
}
const colors = {
  light: { lens: 'f1f2f3', surface: 'ffffff', line: 'd4dfe9', danger: 'b4233c', primary: '006751', focus: '324cb7' },
  dark: { lens: '182f46', surface: '132333', line: '314258', danger: 'ff9da8', primary: '63efc6', focus: '97bfff' },
}

for (const mode of ['light', 'dark']) for (const width of [375, 1000]) {
  test(`visual baseline · ${mode} at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 380 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setContent(`<!doctype html><html data-fjord-mode="${mode}">
      <style>${css}</style>
      <style>body { margin:0; font:14px/20px sans-serif }
        .fj-card { display:grid; gap:16px }
      </style><body>${fixture}</body></html>`)
    await page.keyboard.press('Tab') // Skip link
    await page.keyboard.press('Tab') // Invalid field
    await page.keyboard.press('Tab') // Save
    await expect(page.getByRole('button')).toBeFocused()
    const png = await page.screenshot({ scale: 'css', animations: 'disabled' })
    const layout = layouts[width]
    const [x,y,w] = layout.card
    const targets = {
      rail: layout.rail,
      card: layout.card,
      input: [x+25,y+53,w-50,44],
      button: [x+25,y+141,w-50,44],
      switch: [x+25,y+201,56,32],
    }
    const selectors = { rail: '.fj-rail', card: '.fj-card', input: '.fj-input', button: '.fj-button', switch: '[role=switch]' }
    // Probe solid regions away from text and antialiased edges. The corner
    // sample catches accidental removal of the primary button radius.
    const samples = {
      card: [x+15,y+30,'surface'],
      border: [x+50,y,'line'],
      invalid: [x+25,y+72,'danger'],
      button: [x+40,y+163,'primary'],
      corner: [x+27,y+143,'surface'],
      outline: [x+21,y+163,'focus'],
      // The track stays green while the lens transmits the card's light or dark surface.
      track: [x+41,y+217,'008864'],
      thumb: [x+65,y+217,'lens'],
    }
    const pixels = await page.evaluate(async ({data, samples}) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return Object.fromEntries(Object.entries(samples).map(([key,[x,y]]) =>
        [key, Array.from(ctx.getImageData(x,y,1,1).data.slice(0,3))]))
    }, { data:png.toString('base64'), samples })

    for (const [key, selector] of Object.entries(selectors)) {
      const { x,y,width,height } = await page.locator(selector).boundingBox()
      expect.soft([x,y,width,height].map(Math.round), key).toEqual(targets[key])
    }
    for (const [key,[,,token]] of Object.entries(samples)) {
      const hex = colors[mode][token] ?? token
      const rgb = hex.match(/../g).map(part => parseInt(part,16))
      const delta = pixels[key].map((channel,i) => Math.abs(channel - rgb[i]))
      expect.soft(Math.max(...delta), `${key} expected #${hex}, saw rgb(${pixels[key]})`).toBeLessThanOrEqual(3)
    }
    if (info.errors.length) await info.attach('render', { body:png, contentType:'image/png' })
  })
}

import {test, expect} from '@playwright/test'

// Sample the rendered background behind the text, including any backdrop,
// gradients and tint. Transparent glyphs keep the original box and color.
async function labelContrast(control) {
  const png = (await control.screenshot()).toString('base64')
  return control.evaluate(async (el, data) => {
    const img = new Image()
    img.src = 'data:image/png;base64,'+data
    await img.decode()
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.canvas.width = img.width
    ctx.canvas.height = img.height
    ctx.drawImage(img,0,0)
    const luminance = pixels => {
      const [r,g,b] = Array.from(pixels,v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      return .2126*r + .7152*g + .0722*b + .05
    }
    const fg = luminance(getComputedStyle(el).color.match(/\d+/g))
    const bg = luminance(ctx.getImageData(Math.floor(img.width/2),Math.floor(img.height/2),1,1).data)
    return Math.max(fg,bg)/Math.min(fg,bg)
  },png)
}

for (const theme of ['light','dark']) {
  test('selected and primary labels remain legible during gleam and pressure in '+theme,async ({page})=>{
    await page.goto('/packages/css/style.css')
    await page.setContent(`<!doctype html><html data-fjord-mode="${theme}">
      <link rel="stylesheet" href="/packages/css/style.css">
      <style>button{-webkit-text-fill-color:transparent}main{width:180px;padding:20px;background:var(--fj-bg)}</style>
      <main data-fjord-material="glass">
        <div class="fj-cal-actions"><button aria-pressed="true">Week</button></div>
        <button class="fj-button">Save draft</button>
      </main></html>`)
    await page.evaluate(async ()=>{
      const {observeHighlights} = await import('/packages/glass/dist/highlights.js')
      observeHighlights(document)
    })
    for (const action of await page.getByRole('button').all()) {
      await action.hover()
      await expect(action).toHaveAttribute('data-fj-gleam')
      await expect(action).toHaveCSS('background-image',/radial-gradient/)
      expect(await labelContrast(action)).toBeGreaterThanOrEqual(4.5)
      await action.evaluate(el=>el.style.setProperty('--fj-glass-highlight','1'))
      await page.mouse.down()
      await expect(action).toHaveAttribute('data-fj-pulling')
      expect(await labelContrast(action)).toBeGreaterThanOrEqual(4.5)
      await page.mouse.up()
    }
  })
}

import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

const css = readFileSync('dist/index.html','utf8').match(/<style>([\s\S]+?)<\/style>/)[1]
for (const mode of ['light','dark']) {
  test(`polished edges retain custom fills and solid fallbacks · ${mode}`,async ({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setContent(`<!DOCTYPE html><style>${css}</style>
      <main data-fjord-mode="${mode}" data-fjord-material="glass" style="--fj-primary:#9341ab">
        <button class="fj-button">Send</button>
        <input class="fj-input" aria-label="Subject">
        <div class="fj-toolbar"><button>Format</button></div>
        <button class="fj-liquid">Next</button>
        <input type="checkbox" role="switch" checked class="fj-liquid" aria-label="Glass">
        <input type="checkbox" role="switch" checked class="fj-choice-input" aria-label="Theme">
        <aside data-fjord-material="solid"><button class="fj-liquid">Solid</button></aside>
      </main>`)
    const glass = page.getByRole('switch',{name:'Glass'})
    const theme = page.getByRole('switch',{name:'Theme'})
    await expect(glass).toHaveCSS('background-color','rgb(0, 136, 100)')
    await expect(theme).toHaveCSS('background-color','rgb(147, 65, 171)')
    for (const el of await page.locator('main > *:not(aside)').all()) {
      const layers = await el.evaluate(node=>getComputedStyle(node).boxShadow)
      expect(layers.match(/inset/g)?.length).toBeGreaterThanOrEqual(4)
    }
    const thumb = () => glass.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)
    expect(await thumb()).toContain('linear-gradient')
    await expect(page.getByText('Solid')).toHaveCSS('box-shadow','none')
    await page.emulateMedia({forcedColors:'active'})
    await expect(glass).toHaveCSS('box-shadow','none')
    expect(await thumb()).not.toContain('linear-gradient')
  })
}

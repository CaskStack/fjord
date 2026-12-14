import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

const css = readFileSync('dist/index.html','utf8').match(/<style>([\s\S]+?)<\/style>/)[1]
for (const mode of ['light','dark']) {
  test(`control rhythm and nested sizing · ${mode}`,async ({page})=>{
    await page.setViewportSize({width:320,height:800})
    await page.setContent(`<!doctype html><style>${css}</style>
      <main data-fjord-material="glass" data-fjord-mode="${mode}" style="font:700 13px/1.6 sans-serif">
        <div class="fj-liquid fj-liquid-group"><button aria-pressed="true">Write</button><button>View</button></div>
        <button class="fj-button">Save</button><button class="fj-liquid">Send</button>
        <label class="fj-field">Subject<input class="fj-input"></label>
        <select class="fj-liquid" aria-label="List"><option>All</option></select>
        <div class="fj-tokens"><button>Members ×</button></div>
        <div class="fj-kanban-move"><select aria-label="Lane"><option>Draft</option></select><button disabled>↑</button><button>↓</button></div>
        <button class="fj-liquid" disabled>Unavailable</button>
      </main>`)
    await page.keyboard.press('Tab')
    await expect(page.getByText('Write')).toBeFocused()
    await expect(page.getByText('Write')).toHaveCSS('outline-offset','-4px')
    for (const field of await page.locator('input,select').all()) {
      await expect(field).toHaveCSS('font-size','16px')
      await expect(field).toHaveCSS('font-weight','400')
    }
    for (const button of await page.locator('button:disabled').all()) {
      await expect(button).toHaveCSS('opacity','0.6')
      await expect(button).toHaveCSS('cursor','not-allowed')
    }
    const heights=()=>page.locator('button,input,select').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.offsetHeight))])
    expect(await heights()).toEqual([44])
    await page.locator('main').evaluate(el=>el.style.setProperty('--fj-control-size','3rem'))
    expect(await heights()).toEqual([48])
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
    const shadows=()=>page.locator('.fj-tokens button,.fj-kanban-move button').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).boxShadow))
    const [shadow,...others]=await shadows()
    expect(shadow).not.toBe('none')
    expect(others).toEqual([shadow,shadow])
    await page.locator('main').evaluate(el=>el.style.setProperty('--fj-glass-shadow','none'))
    expect(await shadows()).toEqual(['none','none','none'])
  })
}

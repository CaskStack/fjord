import {test, expect} from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><link rel="stylesheet" href="/packages/css/style.css">
    <main data-fjord-material="glass" style="--fj-glass-speed:1s">
      <div class="fj-tabs"><div role="tablist"><button aria-selected="true">One</button><button>Two</button></div></div>
      <div class="fj-liquid fj-liquid-group"><button aria-pressed="true">Day</button><button>Detailed week</button></div>
    </main>`)
  await page.evaluate(async ()=>{
    const glass = await import('/packages/glass/dist/index.js')
    window.root = document.querySelector('main')
    window.tabs = document.querySelector('[role=tablist]')
    window.group = document.querySelector('.fj-liquid-group')
    window.scope = glass.observeHighlights(root)
    window.select = (host, attr, i) => Array.from(host.children).forEach((child,n)=>child.setAttribute(attr,String(n===i)))
    window.mounted = glass.mountLiquidGlass(group)
    window.field = host=>host.style.getPropertyValue('--fj-selection-lens')
    window.scale = host=>Number(document.getElementById(field(host).split('#')[1]?.split('"')[0])?.querySelector('feDisplacementMap').getAttribute('scale'))
    getComputedStyle(tabs,'::after').left
  })
})

test('one transient lens follows a tab switch and reversal, then releases',async ({page})=>{
  const filters = page.locator('filter')
  await expect(filters).toHaveCount(1)
  // Reverse in the browser as soon as the first lens is visible. A trip
  // may finish while a remote test runner is reading separate assertions.
  const result = await page.evaluate(async ()=>{
    const frame = () => new Promise(requestAnimationFrame)
    const ready = async () => {
      do { await frame() } while (!(scale(tabs)>12))
    }
    const visible = ready()
    select(tabs,'aria-selected',1)
    await visible
    const previous = field(tabs)
    const filter = getComputedStyle(tabs,'::after').backdropFilter
    const count = document.querySelectorAll('filter').length
    select(tabs,'aria-selected',0)
    // A synchronous measurement can cancel the old trip before transitionrun.
    getComputedStyle(tabs,'::after').left
    const continuous = []
    for(let i=0;i<3;i++) {
      await frame()
      continuous.push(field(tabs)===previous && scale(tabs)>0)
    }
    return {filter,count,continuous}
  })
  expect(result.filter).toContain('fj-liquid-')
  expect(result.count).toBe(2)
  expect(result.continuous).toEqual([true,true,true])
  await expect.poll(()=>page.evaluate(()=>field(tabs))).toBe('')
  await expect(filters).toHaveCount(1)
  await page.evaluate(()=>select(tabs,'aria-selected',1))
  await page.waitForFunction(()=>scale(tabs)>0)
  await page.evaluate(()=>scope.destroy())
  await expect(filters).toHaveCount(1)
  expect(await page.evaluate(()=>field(tabs))).toBe('')
})

test('a mounted group retains its base lens, respects quiet scopes and cleans up during motion',async ({page})=>{
  await page.evaluate(()=>{
    scope.destroy()
    select(group,'aria-pressed',1)
  })
  await page.waitForFunction(()=>scale(group)>0)
  await page.evaluate(()=>root.dataset.fjordMaterial='solid')
  await expect.poll(()=>page.evaluate(()=>field(group))).toBe('')
  await page.evaluate(()=>{
    root.dataset.fjordMaterial='glass'
    getComputedStyle(group,'::after').left
    select(group,'aria-pressed',0)
  })
  await page.waitForFunction(()=>scale(group)>0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(()=>page.evaluate(()=>field(group))).toBe('')
  await page.evaluate(()=>mounted.destroy())
  await expect(page.locator('filter')).toHaveCount(0)
})

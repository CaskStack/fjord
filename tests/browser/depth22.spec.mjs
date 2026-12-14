import {test, expect} from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><html data-fjord-mode="light">
    <link rel="stylesheet" href="/packages/css/style.css">
    <main data-fjord-material="glass">
      <section class="fj-card">
        <input class="fj-input" aria-label="Topic" aria-invalid="true">
        <textarea class="fj-liquid" aria-label="Body"></textarea>
        <div class="fj-split-button">
          <button class="fj-button">Save</button>
          <button class="fj-liquid">More</button>
        </div>
        <button class="fj-button" data-variant="secondary">Undo</button>
      </section>
    </main></html>`)
})

const outerOffset = locator=>locator.evaluate(el=>{
  const lengths = getComputedStyle(el).boxShadow.match(/-?[\d.]+px/g)
  return parseFloat(lengths.at(-3))
})

test('field, action and card have distinct depths across modes and nested materials',async ({page})=>{
  const card = page.locator('.fj-card')
  const primary = page.getByText('Save')
  const more = page.getByText('More')
  for (const mode of ['light','dark']) {
    await page.locator('html').evaluate((el,value)=>el.dataset.fjordMode=value,mode)
    for (const input of await page.getByRole('textbox').all()) {
      await expect(input).toHaveCSS('box-shadow',/inset/)
      expect(await outerOffset(input)).toBeLessThanOrEqual(1)
    }
    // Both actions reflect light on release. Only the primary has a tinted wash.
    const secondary = page.getByText('Undo')
    for (const action of [primary,secondary])
      await expect(action).toHaveCSS('background-image',/linear-gradient\(112deg/)
    await expect(primary).toHaveCSS('--fj-wash',/linear-gradient\(145deg/)
    await expect(secondary).toHaveCSS('--fj-wash','none')
    const action = await outerOffset(primary)
    expect(action).toBeGreaterThan(2)
    expect(await outerOffset(more)).toBeCloseTo(action,1)
    expect(await outerOffset(card)).toBeGreaterThan(2*action)
  }
  await card.evaluate(el=>el.dataset.fjordMaterial='solid')
  await expect(primary).toHaveCSS('background-image','none')
  await expect(page.getByLabel('Topic')).toHaveCSS('box-shadow','none')
})

test('author depth, tint and shadow overrides retain validation and keyboard focus',async ({page})=>{
  const topic = page.getByLabel('Topic')
  const card = page.locator('.fj-card')
  await card.evaluate(el=>el.style.cssText='--fj-glass-elevation:0;--fj-glass-tint:#d5eedf')
  expect(await outerOffset(card)).toBe(0)
  await expect(topic).toHaveCSS('background-color','rgb(213, 238, 223)')
  await card.evaluate(el=>el.style.setProperty('--fj-glass-shadow','none'))
  await page.keyboard.press('Tab')
  await expect(topic).toBeFocused()
  await expect(topic).toHaveCSS('outline-style','solid')
  await expect(topic).toHaveCSS('border-top-color','rgb(180, 35, 60)')
  for(const item of [topic,card,page.getByText('Save')]) await expect(item).toHaveCSS('box-shadow','none')
})

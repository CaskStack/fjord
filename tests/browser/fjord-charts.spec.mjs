import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const gallery = page => page.getByRole('region', { name: 'Chart gallery' })
const chart = (page, kind) => gallery(page).locator(`figure[data-fjord-chart="${kind}"]`).first()

test.beforeEach(async ({page}) => {
  await page.goto('/dist/docs/index.html#dashboard')
})

test('keyboard inspection synchronizes by month and exposes exact values without a pointer', async ({page}) => {
  const orders = chart(page, 'grouped-bar')
  const sales = chart(page, 'sparkline')
  const slider = orders.getByRole('slider', {name: /^Inspect Orders by channel/})
  const linked = sales.getByRole('slider', {name: /^Inspect Net sales/})
  await slider.focus()
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext', /Jun/)
  await expect(linked).toHaveAttribute('aria-valuetext', /Jun/)
  await slider.press('ArrowLeft')
  await expect(linked).toHaveAttribute('aria-valuetext', /May/)
  await expect(slider).toBeFocused()
  const summary = orders.locator('summary', {hasText: 'View data'})
  await summary.focus()
  await summary.press('Enter')
  await expect(orders.getByRole('table')).toBeVisible()
  await expect(orders.locator('tbody tr')).toHaveCount(6)
  await expect(orders.locator('tbody tr').last()).toContainText('Jun')
})

for (const kind of ['area','stacked-area','sparkline','grouped-bar','stacked-bar','combo','heatmap',
                      'gauge','scatter','bubble','funnel','waterfall','treemap','sankey','radar']) {
  test(`${kind} fits a narrow screen and respects reduced motion`, async ({page}) => {
    await page.setViewportSize({width:320,height:750})
    await page.emulateMedia({reducedMotion:'reduce'})
    const picker = gallery(page).getByRole('combobox', {name:'Chart type'})
    await picker.selectOption(kind)
    const figure = chart(page,kind)
    const svg = figure.locator('svg[viewBox="0 0 640 300"]').first()
    await expect(svg).toBeVisible()
    const box = await svg.boundingBox()
    expect(box.x,kind).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width,kind).toBeLessThanOrEqual(320)
    expect(await svg.evaluate(el => el.getAnimations({subtree:true})
      .filter(a => a.effect.getTiming().duration > 1).length),kind).toBe(0)
    await figure.locator('summary',{hasText:'View data'}).click()
    await expect(figure.getByRole('table')).toBeVisible()
    expect(await figure.evaluate(el => el.scrollWidth - el.clientWidth),kind).toBeLessThanOrEqual(1)
    await figure.locator('summary',{hasText:'View data'}).click()
  })
}

test('downloaded chart files contain data, vector geometry and a decodable PNG', async ({page}) => {
  const orders = chart(page,'grouped-bar')
  for (const format of ['CSV','SVG','PNG']) {
    const trigger = orders.getByRole('button',{name:new RegExp(format)})
    await trigger.focus()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      trigger.press('Enter'),
    ])
    await expect(trigger).toBeFocused()
    expect(download.suggestedFilename()).toMatch(new RegExp('\\.' + format + '$','i'))
    const bytes = await readFile(await download.path())
    if (format === 'CSV') {
      const rows = bytes.toString().trim().split(/\r?\n/)
      expect(rows).toHaveLength(7)
      expect(rows[1]).toBe('"Jan",58,82')
      expect(rows[6]).toBe('"Jun",139,96')
    } else if (format === 'SVG') {
      expect(await page.evaluate(source => {
        const doc = new DOMParser().parseFromString(source,'image/svg+xml')
        return !!doc.querySelector('svg rect, svg path') && !doc.querySelector('parsererror')
      }, bytes.toString())).toBe(true)
    } else {
      expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
      const dimensions = await page.evaluate(async data => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        return [image.naturalWidth,image.naturalHeight]
      }, bytes.toString('base64'))
      expect(dimensions[0]).toBeGreaterThanOrEqual(640)
      expect(dimensions[1]).toBeGreaterThanOrEqual(300)
    }
  }
})

test('legend changes update inspection while the full table stays available', async ({page}) => {
  const orders = chart(page,'grouped-bar')
  await orders.getByRole('button',{name:'Online'}).click()
  const slider = orders.getByRole('slider',{name:/^Inspect/})
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext','Jun · Tasting room 139')
  await expect(orders.getByRole('button',{name:'Tasting room'})).toBeDisabled()
  await slider.press('Escape')
  await expect(orders.locator('.fj-chart-readout')).toContainText('Select a point')
  await orders.locator('summary').click()
  await expect(orders.getByRole('columnheader',{name:'Online'})).toBeVisible()
})

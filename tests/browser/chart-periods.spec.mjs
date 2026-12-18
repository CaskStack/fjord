import {test,expect} from '@playwright/test'
import {createRequire} from 'node:module'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const gallery = page => page.getByRole('region',{name:'Chart gallery'})
const switcher = page => gallery(page).locator('[data-fjord-periods]')

test.beforeEach(async ({page}) => {
  await page.goto('/dist/docs/index.html#dashboard')
})

test('radar inspects a spoke by pointer and keyboard and toggles outlines from the legend', async ({page}) => {
  await gallery(page).getByRole('combobox',{name:'Chart type'}).selectOption('radar')
  const figure = gallery(page).locator('figure[data-fjord-chart=radar]')
  const readout = figure.locator('.fj-chart-readout')
  await expect(figure.locator('svg path[stroke-linejoin=round]')).toHaveCount(2)
  // The wedge for the third spoke, Tannin, takes the pointer.
  await figure.locator('svg path[fill=transparent]').nth(2).hover({force:true})
  await expect(readout).toHaveText('Tannin · 2022 Pinot noir 5.2 · 2023 Pinot noir 6.1')
  await expect(figure.locator('svg circle')).toHaveCount(2)
  const slider = figure.getByRole('slider',{name:/^Inspect Tasting scores/})
  await slider.focus()
  await slider.press('End')
  await expect(readout).toHaveText(/^Aroma · /)
  await expect(figure.locator('svg text',{hasText:'Aroma'})).toHaveAttribute('font-weight','700')
  await figure.getByRole('button',{name:'2022 Pinot noir'}).click()
  await expect(figure.getByRole('button',{name:'2022 Pinot noir'})).toHaveAttribute('aria-pressed','false')
  await expect(figure.locator('svg > g:not(.fj-chart-ghost) path[stroke-linejoin=round]')).toHaveCount(1)
  await expect(readout).toHaveText('Aroma · 2023 Pinot noir 7.7')
})

test('the period switcher moves with arrow keys, announces the period and eases the same chart', async ({page}) => {
  const group = switcher(page).getByRole('group',{name:'Period'})
  await expect(group.getByRole('radio')).toHaveCount(3)
  await expect(group.getByRole('radio',{name:'7 days'})).toBeChecked()
  const status = switcher(page).getByRole('status')
  await expect(status).toHaveText('')
  const figure = switcher(page).locator('figure')
  await figure.evaluate(el => { el.querySelector('svg').dataset.kept = 'yes' })
  await group.getByRole('radio',{name:'7 days'}).focus()
  await page.keyboard.press('ArrowRight')
  await expect(group.getByRole('radio',{name:'30 days'})).toBeChecked()
  await expect(group.getByRole('radio',{name:'30 days'})).toBeFocused()
  await expect(status).toHaveText('30 days selected. Orders 742, +11% on last month. Online share 55%.')
  await expect(figure.locator('figcaption')).toHaveText('Orders this month')
  await expect(switcher(page).locator('dd').first()).toContainText('742')
  // Same kind, so the chart and its marks stay mounted and ease to the new data.
  await expect(figure.locator('svg')).toHaveAttribute('data-kept','yes')
  const focus = await group.getByRole('radio',{name:'30 days'}).evaluate(el => getComputedStyle(el.parentElement).outlineStyle)
  expect(focus).toBe('solid')
})

test('the period switcher stops motion under reduced motion and fits a narrow screen', async ({page}) => {
  await page.setViewportSize({width:320,height:750})
  await page.emulateMedia({reducedMotion:'reduce'})
  const label = switcher(page).locator('.fj-periods-track label').first()
  expect(await label.evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s')
  expect(await switcher(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  const box = await switcher(page).locator('.fj-periods-track').boundingBox()
  expect(box.x + box.width).toBeLessThanOrEqual(320)
})

test('radar and the period switcher have no axe violations', async ({page}) => {
  await gallery(page).getByRole('combobox',{name:'Chart type'}).selectOption('radar')
  await gallery(page).locator('figure[data-fjord-chart=radar]').waitFor()
  await page.addScriptTag({path:axe})
  const violations = await page.evaluate(async () => (await window.axe.run(document.querySelector('[aria-label="Chart gallery"]'),
    {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target).join(' ')))
  expect(violations).toEqual([])
})

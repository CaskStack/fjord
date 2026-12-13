import { test,expect } from '@playwright/test'
import { build } from 'esbuild'

test.beforeEach(async ({page})=>{
  const {outputFiles} = await build({
    bundle:true, write:false, jsx:'automatic', minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {MetricCard, BarChart, LineChart} from './packages/react/src/charts.tsx'
      import {DonutChart, TrendChart} from './packages/react/src/analytics.tsx'
      const data = [{label:'Email',value:72},{label:'SMS',value:28}]
      const labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
      const series = [{label:'Opens',values:[7,2,3,4,5,6,9]},{label:'Clicks',values:[2,1,0,2,1,3,5]}]
      createRoot(document.querySelector('main')).render(<>
        <MetricCard material="crystal" label="Conversion" value="84%" change={5}/>
        <BarChart material="frosted" title="Channel sales" data={data} formatValue={n=>'$'+n}/>
        <LineChart material="solid" title="Outreach" data={data}/>
        <TrendChart material="elevated" label="Week" labels={labels} series={series}/>
        <DonutChart label="Audience" data={data}/>
        <div className="fj-dashboard-body"><TrendChart label="Inside widget" labels={labels} series={series}/></div>
      </>)
    `},
  })
  await page.setViewportSize({width:320,height:750})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-mode="dark" data-fjord-background="fjord" data-fjord-material="glass"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('chart surfaces and tooltips respect nested materials and accessibility preferences',async ({page})=>{
  const bar = page.getByRole('figure',{name:'Channel sales'})
  await expect(page.locator('.fj-metric')).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(bar).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(page.getByRole('figure',{name:'Outreach'})).toHaveCSS('backdrop-filter','none')
  await expect(page.getByRole('figure',{name:'Audience'})).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await expect(page.getByRole('figure',{name:'Inside widget'})).toHaveCSS('backdrop-filter','none')
  const first = bar.getByRole('button').first()
  await first.hover()
  const tip = bar.getByRole('tooltip')
  await expect(tip).toHaveText('Email: $72')
  await expect(tip).toHaveCSS('backdrop-filter',/blur/)
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
  await first.focus()
  await expect(first).toHaveAccessibleDescription('Email: $72')
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(tip).toHaveCSS('backdrop-filter','none')
  await expect(bar).toHaveCSS('backdrop-filter','none')
  await page.keyboard.press('Tab')
  await expect(tip).toHaveText('SMS: $28')
  await page.keyboard.press('Tab')
  await expect(tip).toHaveCount(0)
})

test('previewing a chart point preserves selection and keyboard access to its data table',async ({page})=>{
  const trend = page.getByRole('figure',{name:'Week'})
  await expect(trend).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  const first = trend.getByRole('button').first()
  await first.focus()
  await expect(first).toHaveAttribute('aria-pressed','false')
  const tip = trend.getByRole('tooltip')
  await expect(tip).toHaveText('Mon, Opens 7, Clicks 2')
  await first.press('Enter')
  await expect(first).toHaveAttribute('aria-pressed','true')
  await trend.getByRole('button').last().focus()
  await expect(tip).toHaveText('Sun, Opens 9, Clicks 5')
  await expect(first).toHaveAttribute('aria-pressed','true')
  const box = await tip.boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x+box.width).toBeLessThanOrEqual(320)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(trend.getByRole('table')).toBeVisible()
  const donut = page.getByRole('figure',{name:'Audience'})
  await donut.getByRole('button').last().focus()
  await expect(donut.getByRole('tooltip')).toContainText('SMS: 28 · 28%')
  await expect(donut.getByRole('button').first()).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Space')
  await expect(donut.getByRole('status')).toContainText('28%')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

test.beforeEach(async ({page})=>{
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {Scheduler, Calendar} from './packages/react/src/calendar.tsx'
      import {DatePicker, TimePicker, DateRangePicker} from './packages/react/src/pickers.tsx'
      createRoot(document.querySelector('main')).render(<>
        <Scheduler material="frosted" defaultDate="2026-12-31"
          defaultEvents={[{id:'review',date:'2026-12-31',time:'10:00',title:'Review'}]}/>
        <Calendar material="crystal" view="week" defaultValue="2026-12-31"/>
        <DatePicker label="Send" material="elevated"/>
        <TimePicker label="Start" material="solid"/>
        <DateRangePicker label="Report" material="glass"/>
      </>)
    `},
  })
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-material="glass" data-fjord-background="fjord"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('calendar optics follow the closest material while dates and events remain lightweight', async ({page})=>{
  await page.setViewportSize({width:320,height:780})
  const scheduler = page.locator('.fj-scheduler')
  const period = scheduler.locator('.fj-cal-period')
  await expect(period).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(page.locator('main > .fj-calendar .fj-cal-period')).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(page.getByLabel('Send',{exact:true})).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await expect(page.getByLabel('Start',{exact:true})).toHaveCSS('backdrop-filter','none')
  await expect(page.getByLabel('End date')).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await expect(scheduler.locator('[data-count]')).toHaveCSS('backdrop-filter','none')
  const event = scheduler.locator('.fj-cal-event')
  await expect(event).toHaveCSS('backdrop-filter','none')
  await event.click()
  const editor = page.getByRole('dialog',{name:'Edit event'})
  await expect(editor).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await editor.getByLabel('Title').fill('Release')
  await editor.getByRole('button',{name:'Save event'}).click()
  await expect(event).toContainText('Release')
  await scheduler.getByRole('button',{name:'Day',exact:true}).click()
  await expect(scheduler.locator('.fj-cal-timeline')).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await scheduler.evaluate(el=>el.dataset.fjordMaterial='solid')
  await expect(period).toHaveCSS('backdrop-filter','none')
  await page.emulateMedia({forcedColors:'active'})
  await expect(page.getByLabel('Send',{exact:true})).toHaveCSS('backdrop-filter','none')
})

test('calendar drag and keyboard selection can cross a year boundary', async ({page})=>{
  const scheduler = page.locator('.fj-scheduler')
  const tomorrow = scheduler.locator('[data-date="2027-01-01"]')
  await scheduler.locator('.fj-cal-event').dragTo(tomorrow)
  await expect(scheduler.getByRole('status')).toContainText('Review moved')
  await expect(tomorrow).toHaveAttribute('aria-pressed','true')
  await scheduler.evaluate(el=>el.dir='rtl')
  await tomorrow.press('ArrowRight')
  await expect(scheduler.locator('[data-date="2026-12-31"]')).toBeFocused()
})

test('contrast preset removes calendar decorations across nested materials', async ({page})=>{
  const event = page.locator('.fj-cal-event')
  await event.click()
  const dialog = page.getByRole('dialog')
  const backdrop = () => dialog.evaluate(el=>getComputedStyle(el,'::backdrop').backdropFilter)
  await expect.poll(backdrop).toBe('blur(4px)')
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(event).toHaveCSS('box-shadow','none')
  await expect(event).toHaveCSS('background-color',/^rgb\(/)
  await expect(dialog).toHaveCSS('backdrop-filter','none')
  await expect.poll(backdrop).toBe('none')
})

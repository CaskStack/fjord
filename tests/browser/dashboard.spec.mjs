import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(async ({page}) => {
  await page.goto('/dist/docs/index.html#dashboard')
})

test('customize and restore a saved report layout',async ({page}) => {
  // Eight steps across a reload of the heaviest docs page, which draws WebGL orbs in software on
  // CI. On a two-worker runner the steps before the reload alone have taken 22 seconds.
  test.setTimeout(60000)
  const report = page.locator('.report-demo')
  const widgets = report.locator('[data-widget]:visible')
  await report.getByRole('button',{name:'Customize'}).click()
  const handle = report.locator('[data-widget="trend"] .fj-dashboard-grip')
  await handle.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-120))
  await handle.dragTo(report.locator('[data-widget="channels"] .fj-dashboard-title'))
  await expect(widgets.first()).toHaveAttribute('data-widget','channels')
  await report.getByRole('button',{name:'Full width · Channel mix'}).click()
  await report.getByRole('checkbox',{name:'Channel detail'}).uncheck()
  await page.reload()
  await expect(widgets).toHaveCount(2)
  await expect(widgets.first()).toHaveAttribute('data-wide','true')
  await report.getByRole('button',{name:'Report actions'}).click()
  await report.getByRole('option',{name:'Restore channel detail'}).click()
  await expect(widgets).toHaveCount(3)
  await report.getByRole('button',{name:'Report actions'}).click()
  await report.getByRole('option',{name:'Reset widget layout'}).click()
  await expect(widgets.first()).toHaveAttribute('data-widget','trend')
})

test('select chart points and change period through contextual commands',async ({page}) => {
  const report = page.locator('.report-demo')
  await report.getByRole('button',{name:/^Mon/}).click()
  await expect(report.getByRole('button',{name:/^Mon/})).toHaveAttribute('aria-pressed','true')
  await report.getByRole('button',{name:/^SMS/}).click()
  await expect(report.locator('.report-detail')).toContainText('16%')
  await report.getByRole('button',{name:'Report actions'}).click()
  await report.getByRole('option',{name:'Show last 30 days'}).click()
  await expect(report.locator('.report-detail')).toContainText('20%')
  await report.getByRole('button',{name:'Report actions'}).click()
  await expect(report.getByRole('option',{name:'Show last 30 days'})).toHaveCount(0)
  const [download] = await Promise.all([page.waitForEvent('download'),report.getByRole('option',{name:'Download report CSV'}).click()])
  expect(await readFile(await download.path(),'utf8')).toBe('days,channel,delivered,clicks\r\n30,Email,4000,550\r\n30,SMS,1000,200\r\n')
})

test('mobile guide, orb, cancellation and local replies',async ({page}) => {
  await page.setViewportSize({width:375,height:812})
  const report = page.locator('.report-demo')
  const guide = report.getByRole('button',{name:'How it works'})
  await guide.click()
  await expect(page.getByRole('dialog',{name:'Report guide'})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeFocused()
  const requests = []
  page.on('request',r=>requests.push(r.url()))
  const orb = report.getByRole('button',{name:/Change orb appearance/})
  await orb.click()
  await expect(orb).toHaveAccessibleName(/glacier/)
  await report.getByRole('button',{name:'Compare channels'}).click()
  await page.keyboard.press('Escape')
  await report.getByRole('button',{name:'Retry'}).click()
  await expect(report.getByRole('log')).toContainText('SMS had 48 clicks from 300 deliveries')
  expect(requests).toEqual([])
})

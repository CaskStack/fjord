import { test, expect } from '@playwright/test'
import { createRequire } from 'node:module'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const checks = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

// Audit the actual release artifacts, including their styles and browser behavior.
const scenarios = [
  ...['WorkspaceShell','DataGrid','AnalyticsDashboard','SmartForm','tokens','vue'].flatMap(view=>[
    [view,320,'dark'],[view,1280,'light']
  ]),
  ['studio', 1280, 'dark'],
  ['studio', 375, 'light'],
  ['studio', 375, 'light', 'assistant'],
  ['studio', 1280, 'dark', 'assistant'],
  ['lab', 1280, 'dark'],
  ['lab', 375, 'light'],
  ['lab', 320, 'contrast'],
  ['start', 1280, 'light'],
  ['start', 320, 'dark'],
  ['GlassDropdown', 320, 'dark', 'menu'],
  ['GlassDialog', 375, 'light', 'rename'],
  ['GlassDialog', 1280, 'dark', 'rename'],
  ['schedule', 320, 'dark', 'editor'],
  ['schedule', 1280, 'light', 'editor'],
  ['schedule', 1280, 'dark'],
  ['schedule', 320, 'light'],
  ['planner', 1280, 'light'],
  ['planner', 375, 'dark'],
  ['theme', 1280, 'dark'],
  ['controls', 1280, 'light'],
  ['controls', 320, 'dark'],
  ['FjordProvider', 1280, 'dark'],
  ['FjordProvider', 320, 'light'],
  ['glass-designer', 1280, 'light'],
  ['glass-designer', 320, 'dark'],
  ['orb-designer', 1280, 'dark'],
  ['orb-designer', 320, 'light'],
  ['playground', 375, 'light'],
  ['composer', 1280, 'light'],
  ['composer', 375, 'dark'],
  ['dashboard', 1280, 'light'],
  ['dashboard', 375, 'dark'],
  ['workflow', 1280, 'light'],
  ['workflow', 375, 'dark'],
  ['workflow', 1280, 'dark', 'Audience'],
  ['workflow', 375, 'light', 'Audience'],
]

for (const [view, width, mode, panel] of scenarios) {
  test(`accessibility · ${view} · ${width}px · ${mode}${panel ? " · "+panel : ""}`, async ({page}, info) => {
    await page.setViewportSize({width, height:840})
    await page.emulateMedia({reducedMotion:'reduce'})
    const studio = view === 'studio'
    const lab = view === 'lab'
    await page.goto(lab ? '/dist/lab/index.html' : studio ? '/dist/index.html' : '/dist/docs/index.html#' + view)
    if (lab) {
      await page.getByLabel('Theme').selectOption(mode)
      await expect(page.getByRole('tab',{name:'Preview'})).toBeVisible()
    } else if (studio) {
      await expect(page.locator('#catalog [role=tablist]').first()).toBeVisible()
      if (mode === 'light') {
        await page.locator('#mode').click()
        await page.locator('.glass-code summary').click()
        await expect(page.locator('.glass-code pre')).toBeVisible()
      }
    } else {
      await expect(page.locator('#content h1')).toBeVisible()
      if (view !== 'start') await expect(page.locator('#index a[aria-current=page]')).toHaveAttribute('href', '#' + view)
      if (mode === 'dark') await page.locator('.docs-bar').getByRole('button',{name:'Dark',exact:true}).click()
    }
    if (panel === 'assistant') {
      await page.getByRole('link',{name:'Assistant',exact:true}).click()
      const report=page.locator('#catalog')
      await report.getByRole('button',{name:'Ask',exact:true}).click()
      await expect(report.getByRole('button',{name:'Approve',exact:true})).toBeVisible()
    }
    if (panel === 'Audience') await page.getByRole('radio',{name:panel,exact:true}).check()
    if (panel === 'editor') {
      await page.getByRole('button',{name:'Add event',exact:true}).click()
      await expect(page.getByRole('dialog',{name:'Add event'})).toBeVisible()
    }
    if (panel === 'menu' || panel === 'rename') {
      await page.getByRole('button',{name:'Actions',exact:true}).first().press('Enter')
      const item = page.getByRole('menuitem',{name:'Rename draft'})
      await expect(item).toBeVisible()
      if (panel === 'rename') {
        await item.press('Enter')
        await expect(page.getByRole('dialog',{name:'Rename draft'})).toBeVisible()
      }
    }
    await expect(page.locator('html')).toHaveAttribute(lab ? 'data-fjord-preset' : 'data-fjord-mode',mode)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.addScriptTag({path:axe})
    const results = await page.evaluate(async tags => {
      const { violations, incomplete, passes } = await window.axe.run(document, {
        runOnly: {type: 'tag', values: tags},
        resultTypes: ['violations', 'incomplete'],
      })
      const summarize = ({id, nodes}) => ({
        id, nodes: nodes.map(({target, failureSummary}) => ({target, failureSummary})),
      })
      return {passedRules:passes.length, violations:violations.map(summarize), needsReview:incomplete.map(summarize)}
    }, checks)
    await info.attach('axe-results', {body:JSON.stringify(results, null, 2), contentType:'application/json'})
    expect(results.passedRules).toBeGreaterThan(0)
    expect(results.violations).toEqual([])
  })
}

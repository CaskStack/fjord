import {expect,test} from '@playwright/test'
import {build} from 'esbuild'

const url = '/dist/index.html#motion'
const gallery = page => page.locator('#motion-gallery')
const workspace = page => page.locator('#catalog')
async function analytics(page) {
  await page.goto(url)
  await gallery(page).getByRole('button',{name:/Try in Analytics/}).click()
  const app = workspace(page)
  await expect(app.getByRole('tab',{name:'Analytics'})).toBeFocused()
  return app
}

test('Studio filters update rolling totals, direction, charts and the selected breakdown',async ({page})=>{
  const app = await analytics(page)
  const card = app.locator('.rm-card').first()
  const trigger = card.getByRole('button')
  await expect(card.locator('.fj-micro-sr')).toHaveText('11,360')
  await app.evaluate(el=>{
    window.rolls = 0
    el.addEventListener('transitionrun',event=>{
      if(event.target.matches('.fj-roll > span')) window.rolls++
    })
  })
  await expect(card.locator('.rm-delta')).toHaveAttribute('data-direction','up')
  await trigger.focus()
  await expect(trigger.locator('span')).toHaveCSS('opacity','1')
  await trigger.press('Enter')
  const detail = app.locator('.rm-detail')
  await expect(detail.getByText('Back')).toBeFocused()
  await expect(detail.locator('li')).toHaveCount(7)
  await expect(detail.locator('li').first()).toBeVisible()
  expect(await detail.locator('li').evaluateAll(items=>items.map(el=>getComputedStyle(el).animationDelay))).toEqual(
    ['0s','0.028s','0.056s','0.084s','0.112s','0.14s','0.14s'])
  await app.getByRole('button',{name:'SMS',exact:true}).click()
  await expect(card.locator('.fj-micro-sr')).toHaveText('1,840')
  await expect.poll(()=>page.evaluate(()=>window.rolls)).toBeGreaterThan(0)
  await expect(detail.locator('li')).toHaveCount(3)
  await expect(app.locator('figure').last()).not.toContainText('Harvest weekend')
  await app.getByRole('radio',{name:'Last week'}).check()
  await expect(card.locator('.fj-micro-sr')).toHaveText('1,865')
  await expect(detail.locator('li').first()).toContainText('625')
  await detail.getByText('Back').press('Escape')
  await expect(trigger).toBeFocused()
  await expect(detail).toHaveCount(0)
  await trigger.click()
  await app.getByRole('button',{name:'Inspect Clicks',exact:true}).click()
  await expect(detail.getByText('Clicks by campaign')).toBeVisible()
  await detail.getByText('Back').click()
  await expect(app.getByRole('button',{name:'Inspect Clicks',exact:true})).toBeFocused()
})

test('Studio saves one report, restores filters and recovers from storage errors',async ({page})=>{
  await page.addInitScript(()=>{
    const write = Storage.prototype.setItem
    window.saves = 0
    Storage.prototype.setItem = function(key,value) {
      if(key==='fjord-studio-report' && ++window.saves===1) throw new Error('Full')
      return write.call(this,key,value)
    }
  })
  const app = await analytics(page)
  await app.getByRole('radio',{name:'Last week'}).check()
  await app.getByRole('button',{name:'Email',exact:true}).click()
  const save = app.locator('.rm-save')
  await save.getByRole('button').click()
  await expect(save).toHaveAttribute('data-state','busy')
  await expect(save.getByRole('status')).toContainText('Could not save')
  await save.getByText('Retry save').press('Enter')
  await save.getByRole('button').press('Enter')
  await expect(save.getByRole('status')).toContainText('Saved locally')
  expect(await page.evaluate(()=>window.saves)).toBe(2)
  await page.reload()
  await app.getByRole('tab',{name:'Analytics'}).click()
  await app.getByText('Restore Email · Last week').click()
  await expect(app.getByRole('radio',{name:'Last week'})).toBeFocused()
  await expect(app.getByRole('button',{name:'Email',exact:true})).toHaveAttribute('aria-pressed','true')
})

test('replay compares modes, applies timing, preserves focus and cancels stale work',async ({page})=>{
  await page.goto(url)
  const lab = gallery(page)
  const replay = lab.getByRole('button',{name:/Replay/})
  await lab.getByLabel('Duration').press('End')
  // WebKit does not focus buttons on pointer clicks. Verify keyboard focus
  // remains on Replay when the three detail panels open automatically.
  await replay.press('Enter')
  await replay.press('Enter')
  await expect(lab.locator('.rm-detail li:visible')).toHaveCount(9)
  await expect(replay).toBeFocused()
  expect(await lab.locator('.rm-detail').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationDuration))).toEqual(['0.28s','0s','0s'])
  await lab.getByText('Compare',{exact:true}).click()
  await replay.click()
  await expect(lab.locator('.fj-rolling .fj-micro-sr')).toHaveText(['1,034','1,034','1,034'])
  expect(await lab.locator('.rm-period').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n,'::before').transitionDuration))).toEqual(['0.28s','0s','0s'])
  await lab.getByText('Recover',{exact:true}).click()
  await replay.click()
  await expect(lab.getByRole('button',{name:'Retry save'})).toHaveCount(3)
  await lab.getByRole('button',{name:'Retry save'}).first().click()
  await expect(lab.locator('.rm-save [role=status]').filter({hasText:'Preview saved'})).toHaveCount(1)
  await lab.getByText('Confirm',{exact:true}).click()
  await replay.click()
  await lab.getByText('Navigate',{exact:true}).click()
  await lab.getByRole('radio',{name:'Last week'}).first().press('ArrowRight')
  await expect(lab.getByRole('radio',{name:'This week'}).first()).toBeChecked()
  expect(await page.evaluate(()=>localStorage.getItem('fjord-studio-report'))).toBeNull()
})

test('motion search and reusable code work offline in the bundled Studio',async ({page})=>{
  await page.goto(url)
  await page.context().setOffline(true)
  const lab = gallery(page)
  const search = lab.getByRole('searchbox')
  await search.fill('unmatched')
  await lab.getByText('Clear search').click()
  await search.fill('skeleton')
  await expect(lab.getByRole('button',{pressed:true})).toHaveText('Inspect')
  await lab.getByText('React source',{exact:true}).click()
  await expect(lab.locator('pre').first()).toContainText('export function ReportDetail')
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:text=>window.copied=text}}))
  await lab.getByText('Copy React source').click()
  expect(await page.evaluate(()=>window.copied)).toEqual(await lab.locator('pre code').first().textContent())
  for (const action of ['Inspect','Compare','Navigate','Confirm','Recover']) {
    await search.fill('')
    await lab.getByText(action,{exact:true}).first().click()
    const contents = await lab.locator('pre').first().textContent()
    await build({stdin:{contents,loader:'jsx',resolveDir:process.cwd()},jsx:'automatic',bundle:true,write:false,external:['./report-motion.css','@caskstack/fjord-css']})
  }
})

test('touch actions stay visible and reduced motion suppresses Studio and gallery animation',async ({browser})=>{
  const page = await browser.newPage({viewport:{width:360,height:760},hasTouch:true,reducedMotion:'reduce'})
  try {
    const app = await analytics(page)
    const card = app.locator('.rm-card').first()
    await expect(card.locator('button span')).toHaveCSS('opacity','1')
    await card.getByRole('button').tap()
    await expect(app.locator('.rm-detail')).toHaveCSS('animation-name','none')
    await expect(app.locator('.rm-detail li').first()).toBeVisible()
    await gallery(page).getByRole('button',{name:/Replay/}).tap()
    await expect(gallery(page).locator('.rm-detail')).toHaveCount(3)
    expect(await gallery(page).locator('.rm-detail').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationName))).toEqual(['none','none','none'])
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  } finally { await page.close() }
})

test('Studio motion controls stop effects without losing the active period or metric', async ({page})=>{
  await page.addInitScript(()=>{document.startViewTransition=undefined})
  const app = await analytics(page)
  await app.getByRole('radio',{name:'Last week'}).check()
  await app.getByRole('button',{name:'Inspect Clicks',exact:true}).click()
  for (const mode of ['reduced','none']) {
    await app.getByLabel('Report motion').selectOption(mode)
    await expect(app.getByRole('radio',{name:'Last week'})).toBeChecked()
    await expect(app.getByText('Clicks by campaign',{exact:true}).first()).toBeVisible()
    await expect(app.locator('.rm-detail')).toHaveCSS('animation-name','none')
    await expect(app.locator('.fj-roll > span').first()).toHaveCSS('transition-duration','0s')
    await expect(app.locator('.rm-card').first()).toHaveCSS('transition-duration','0s')
  }
})

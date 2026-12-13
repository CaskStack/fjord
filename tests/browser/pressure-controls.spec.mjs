import { test, expect } from '@playwright/test'
import { build } from 'esbuild'

let fixture
test.beforeAll(async () => {
  const {outputFiles} = await build({
    bundle:true, write:false, jsx:'automatic', minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {FjordProvider} from './packages/react/src/material.tsx'
      import {Tabs, Toolbar, Menu} from './packages/react/src/navigation.tsx'
      import {Calendar} from './packages/react/src/calendar.tsx'
      import {Checkbox} from './packages/react/src/controls.tsx'
      import {GlassSegmentedControl, GlassRadioGroup} from './packages/react/src/segments.tsx'
      import {GlassDock} from './packages/react/src/dock.tsx'
      const options = [{label:'Today',value:'a'},{label:'Tomorrow',value:'b'},{label:'Later',value:'c',disabled:true}]
      const items = options.slice(0,2).map(({label})=>({label,content:label+' tasks'}))
      createRoot(document.querySelector('main')).render(<>
        <FjordProvider material="glass" data-fjord-motion="spring">
          <Tabs items={items}/>
          <Toolbar><button><span>Export</span></button><button aria-disabled="true">Save</button></Toolbar>
          <Menu label="Share"><a href="#email">Email</a></Menu>
          <Checkbox label="Published"/>
          <div dir="rtl"><Calendar view="week" defaultValue="2026-12-31"/></div>
        </FjordProvider>
        <GlassSegmentedControl label="Start" options={options} defaultValue="a"/>
        <GlassRadioGroup label="Finish" options={options} defaultValue="a"/>
        <GlassDock label="Workspace" items={[{label:'Reports',href:'#reports'}]}/>
      </>)
    `},
  })
  fixture = outputFiles[0].text
})

test.beforeEach(async ({page}) => {
  await page.goto('/packages/css/style.css')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main></main>')
  await page.addScriptTag({content:fixture})
})

async function hold(page, target) {
  await target.hover()
  await page.mouse.down()
  await expect(target).toHaveAttribute('data-fj-pulling')
  await expect(target).not.toHaveCSS('scale','none')
}

test('pulling a scoped tab moves the lens and leaves selection to click and arrow keys', async ({page}) => {
  const tab = page.getByRole('tab',{name:'Tomorrow'})
  await hold(page,tab)
  const {x,y,width,height} = await tab.boundingBox()
  await page.mouse.move(x+width*.75,y+height/2)
  await expect.poll(()=>tab.evaluate(el=>parseFloat(getComputedStyle(el).translate))).toBeGreaterThan(0)
  await expect(tab).not.toHaveCSS('box-shadow','none')
  await expect(tab).toHaveCSS('background-image',/radial-gradient/)
  await expect(tab).toHaveAttribute('aria-selected','false')
  await page.mouse.up()
  await expect(page.getByRole('tabpanel')).toHaveText('Tomorrow tasks')
  await expect(tab).not.toHaveAttribute('data-fj-pulling')
  await tab.press('ArrowLeft')
  await expect(page.getByRole('tabpanel')).toHaveText('Today tasks')
  await expect(page.locator('[data-fj-pulling]')).toHaveCount(0)
})

test('pressure preserves RTL arrows, day selection, checkboxes and menu disclosure', async ({page}) => {
  const next = page.getByRole('button',{name:'Next week'})
  await hold(page,next)
  await expect(next).toHaveCSS('transform',/^matrix\(-1,/)
  await page.mouse.up()
  await expect(page.locator('[data-date="2027-01-07"]')).toHaveAttribute('aria-pressed','true')
  const day = page.locator('[data-date="2027-01-08"]')
  await hold(page,day)
  await page.mouse.up()
  await expect(day).toHaveAttribute('aria-pressed','true')
  const checkbox = page.getByRole('checkbox')
  await hold(page,checkbox)
  await page.mouse.up()
  await expect(checkbox).toBeChecked()
  const summary = page.locator('.fj-menu summary')
  await hold(page,summary)
  await page.mouse.up()
  await expect(page.getByRole('link',{name:'Email'})).toBeVisible()
  await summary.press('Escape')
  await expect(summary).toBeFocused()
})

test('standalone glass choices and dock respond without a provider and keep native behavior',async ({page})=>{
  for (const group of ['.fj-segments','.fj-glass-radios']) {
    const control = page.locator(group)
    const target = control.locator(group==='.fj-segments'?'label':'.fj-liquid-badge')
    await target.last().hover()
    await page.mouse.down()
    await expect(control.locator('[data-fj-pulling]')).toHaveCount(0)
    await page.mouse.up()
    await hold(page,target.nth(1))
    await page.mouse.up()
    await expect(control.getByRole('radio',{name:'Tomorrow'})).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(control.getByRole('radio',{name:'Today'})).toBeChecked()
  }
  await hold(page,page.getByRole('link',{name:'Reports'}))
  await page.mouse.up()
  await expect(page).toHaveURL(/#reports$/)
})

test('scoped pressure skips quiet and disabled controls and stops when motion is reduced',async ({page})=>{
  const bar = page.getByRole('toolbar')
  const action = bar.getByRole('button',{name:'Export'})
  const idle = async target=>{
    await target.hover()
    await page.mouse.down()
    await expect(bar.locator('[data-fj-pulling]')).toHaveCount(0)
    await page.mouse.up()
  }
  await idle(bar.getByRole('button',{name:'Save'}))
  for (const [name,value] of [['material','solid'],['motion','none'],['preset','contrast']]) {
    await bar.evaluate((el,[key,v])=>el.setAttribute('data-fjord-'+key,v),[name,value])
    await idle(action)
    await bar.evaluate((el,key)=>el.removeAttribute('data-fjord-'+key),name)
  }
  await hold(page,action)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(action).not.toHaveAttribute('data-fj-pulling')
  await page.mouse.up()
  await idle(action)
})

test('native observers cover inserted controls, ignore editable and draggable surfaces, and clean up mid-press',async ({page})=>{
  await page.evaluate(async ()=>{
    const {observeHighlights} = await import('/packages/glass/dist/highlights.js')
    const root = document.body.appendChild(document.createElement('aside'))
    root.dataset.fjordMaterial='glass'
    window.scope = observeHighlights(root)
    root.innerHTML='<div class="fj-tokens"><button>Remove</button></div><input class="fj-input"><button class="fj-cal-event" draggable="true">Review</button>'
  })
  const root = page.locator('aside')
  for (const target of [root.getByRole('textbox'),root.getByText('Review')]) {
    await target.hover()
    await page.mouse.down()
    await expect(root.locator('[data-fj-pulling]')).toHaveCount(0)
    await page.mouse.up()
  }
  const token = root.getByText('Remove')
  const clean = ()=>token.evaluate(el=>!el.matches('[data-fj-pulling],[data-fj-gleam]') &&
    !['pull','tilt','squish','gather','pointer-x','pointer-y'].some(key=>el.style.getPropertyValue('--fj-'+key)))
  await hold(page,token)
  await expect(token).toHaveAttribute('data-fj-gleam')
  await root.evaluate(el=>el.dataset.fjordMaterial='solid')
  await expect.poll(clean).toBe(true)
  await page.mouse.up()
  await root.evaluate(el=>el.dataset.fjordMaterial='glass')
  await hold(page,token)
  await page.evaluate(()=>window.scope.destroy())
  expect(await clean()).toBe(true)
  await page.mouse.up()
  await token.hover()
  await page.mouse.down()
  expect(await clean()).toBe(true)
  await page.mouse.up()
})

test('the selected tab and its lens stay inside both edges during outward pulls', async ({page})=>{
  const rail = page.getByRole('tablist')
  for (const dir of ['ltr','rtl']) {
    await rail.evaluate((el,d)=>el.dir=d,dir)
    for(const first of [true,false]) {
      const tab = rail.getByRole('tab').nth(first?0:1)
      await tab.click()
      await expect(tab).not.toHaveAttribute('data-fj-pulling')
      const {x,y,width,height}=await tab.boundingBox()
      await page.mouse.down()
      const side = first === (dir==='ltr') ? -1 : 1
      await page.mouse.move(x+width/2+side*90,y+height/2+25)
      await expect.poll(()=>tab.evaluate(el=>Math.abs(parseFloat(getComputedStyle(el).translate)))).toBeGreaterThan(.5)
      const overflow = ()=>tab.evaluate(el=>{
        const parent=el.parentElement, r=parent.getBoundingClientRect(), t=el.getBoundingClientRect()
        const lens=getComputedStyle(parent,'::after')
        const left=parseFloat(lens.left)
        return Math.max(r.left-t.left,t.right-r.right,r.top-t.top,t.bottom-r.bottom,
          lens.content==='none' ? 0 : Math.max(-left,left+parseFloat(lens.width)-parent.clientWidth))
      })
      expect(await overflow()).toBeLessThanOrEqual(.5)
      await page.mouse.up()
      await expect(tab).not.toHaveAttribute('data-fj-pulling')
      await expect(tab).toHaveAttribute('aria-selected','true')
    }
  }
})

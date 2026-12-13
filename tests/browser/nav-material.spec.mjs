import { test, expect } from '@playwright/test'
import { build } from 'esbuild'

test.beforeEach(async ({page})=>{
  const {outputFiles} = await build({
    bundle:true, write:false, jsx:'automatic', minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {AppShell,Navbar,Sidebar,Breadcrumb,Pagination,Tabs,Menu,Toolbar,Accordion,Collapsible} from './packages/react/src/navigation.tsx'
      const items = ['All','Under review','Scheduled campaigns'].map(label=>({label, content:label+' items'}))
      createRoot(document.querySelector('main')).render(
        <AppShell material="glass" mainAs="div"
          header={<Navbar material="elevated"><a href="#start">Workspace</a></Navbar>}
          sidebar={<Sidebar material="crystal"><a href="#saved">Saved</a></Sidebar>}>
          <Breadcrumb items={[{label:'Home',href:'#start'},{label:'Reports'}]}/>
          <Tabs items={items} material="frosted"/>
          <Toolbar><button>New</button><button>Export</button></Toolbar>
          <Menu label="More"><a href="#help">Help</a></Menu>
          <Accordion items={items}/>
          <Collapsible label="Details">Content</Collapsible>
          <Pagination page={1} totalPages={3} onPageChange={()=>{}}/>
        </AppShell>
      )
    `},
  })
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-background="fjord"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('navigation respects material boundaries, keyboard use, contrast and solid fallback',async ({page})=>{
  await expect(page.locator('.fj-navbar')).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await expect(page.locator('.fj-sidebar')).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  for(const selector of ['.fj-breadcrumb','.fj-pagination','.fj-toolbar','.fj-menu summary','.fj-accordion details','.fj-collapsible']){
    await expect(page.locator(selector).first()).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  }
  const menu = page.locator('.fj-menu summary')
  await menu.press('Enter')
  await expect(page.getByRole('link',{name:'Help'})).toBeVisible()
  await menu.press('Escape')
  await expect(menu).toBeFocused()
  await page.locator('.fj-shell').evaluate(el=>el.dataset.fjordMaterial='solid')
  await expect(page.locator('.fj-toolbar')).toHaveCSS('backdrop-filter','none')
  await expect(page.getByRole('tablist')).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(page.getByRole('tablist')).toHaveCSS('backdrop-filter','none')
  await expect(page.locator('.fj-navbar')).toHaveCSS('backdrop-filter','none')
})

test('tab lens follows unequal tabs in RTL and stops sliding with reduced motion',async ({page})=>{
  await page.setViewportSize({width:320,height:750})
  const strip = page.getByRole('tablist')
  const lens = prop=>strip.evaluate((el,key)=>getComputedStyle(el,'::after').getPropertyValue(key),prop)
  await strip.evaluate(el=>el.style.direction='rtl')
  await page.getByRole('tab',{name:'All'}).press('ArrowLeft')
  await expect(page.getByRole('tab',{name:'Under review'})).toBeFocused()
  await expect(page.getByRole('tabpanel')).toHaveText('Under review items')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  if(await page.evaluate(()=>CSS.supports('anchor-scope:--fj-tab') && CSS.supports('width:anchor-size(width)'))){
    await expect.poll(()=>lens('transition-duration')).not.toBe('0s')
    await expect.poll(()=>strip.evaluate(el=>{
      const active = el.querySelector('[aria-selected=true]')
      const style = getComputedStyle(el,'::after')
      return Math.abs(parseFloat(style.width)-active.offsetWidth)+Math.abs(parseFloat(style.right)-(el.clientWidth-active.offsetLeft-active.offsetWidth))
    })).toBeLessThan(2)
    await page.locator('main').evaluate(el=>el.dataset.fjordMotion='none')
    await expect.poll(()=>lens('transition-duration')).toBe('0s')
    await page.locator('main').evaluate(el=>delete el.dataset.fjordMotion)
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect.poll(()=>lens('transition-duration')).toBe('0s')
  }
  await page.keyboard.press('End')
  await expect(page.getByRole('tab',{name:'Scheduled campaigns'})).toBeFocused()
})

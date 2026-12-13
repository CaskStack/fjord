import { test, expect } from '@playwright/test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { GlassButtonGroup, GlassSegmentedControl } from '@caskstack/fjord-react'

const fixture = renderToStaticMarkup(h('form',null,
  h(GlassSegmentedControl,{label:'View',name:'view',defaultValue:'mine',options:[
    {value:'mine',label:'Mine'}, {value:'old',label:'Archived',disabled:true},
    {value:'all',label:'Entire organization'},
  ]}),
  h(GlassButtonGroup,{'aria-label':'Layout'},
    h('button',{type:'button','aria-pressed':true},'List'),
    h('button',{type:'button','aria-pressed':false},'Detailed grid')),
))

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css">'+fixture)
})

// Compare to actual layout, including wrapped rows and fractions of a pixel.
const aligned = group => group.evaluate(el=>{
  const lens = getComputedStyle(el,'::after')
  const track = el.getBoundingClientRect()
  const target = el.querySelector('label:has(:checked), [aria-pressed=true]').getBoundingClientRect()
  return Math.max(
    Math.abs(parseFloat(lens.left) - (target.left-track.left-el.clientLeft)),
    Math.abs(parseFloat(lens.top) - (target.top-track.top-el.clientTop)),
    Math.abs(parseFloat(lens.width) - target.width),
    Math.abs(parseFloat(lens.height) - target.height),
  )
})

test('selection lens follows native keys, form reset, wrapping and RTL',async ({page})=>{
  const track = page.locator('.fj-segments')
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
  await track.evaluate(el=>el.addEventListener('transitionrun',event=>{
    if(event.pseudoElement==='::after' && event.propertyName==='left') el.dataset.slid='true'
  }))
  await page.getByLabel('Mine').press('ArrowRight')
  await expect(page.getByLabel('Entire organization')).toBeChecked()
  await expect(track).toHaveAttribute('data-slid','true')
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
  await page.setViewportSize({width:265,height:450})
  await track.evaluate(el=>el.dir='rtl')
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
  await page.locator('form').evaluate(form=>form.reset())
  await expect(page.getByLabel('Mine')).toBeChecked()
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
})

test('button lens follows committed state only and preserves fallback selections',async ({page})=>{
  const track = page.getByRole('group',{name:'Layout'})
  const indicator = () => track.evaluate(el=>getComputedStyle(el,'::after').content)
  await track.getByText('Detailed grid').click()
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
  await track.evaluate(el=>{
    el.firstElementChild.ariaPressed='false'
    el.lastElementChild.ariaPressed='true'
  })
  await expect.poll(()=>aligned(track)).toBeLessThan(1)
  await track.evaluate(el=>el.firstElementChild.ariaPressed='true')
  await expect.poll(indicator).toBe('none')
  for(const button of await track.getByRole('button').all()) await expect(button).not.toHaveCSS('background-image','none')
  await track.evaluate(el=>el.firstElementChild.ariaPressed='false')
  for(const [attr,value] of [['material','solid'],['motion','none'],['preset','contrast']]) {
    await track.evaluate((el,[key,val])=>el.setAttribute('data-fjord-'+key,val),[attr,value])
    await expect.poll(indicator).toBe('none')
    if (value==='solid') {
      const selected = track.locator('[aria-pressed=true]')
      await expect(selected).toHaveCSS('background-image','none')
      await expect(selected).toHaveCSS('background-color',/^rgb\(/)
    }
    await track.evaluate((el,key)=>el.removeAttribute('data-fjord-'+key),attr)
    await expect.poll(()=>aligned(track)).toBeLessThan(1)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(indicator).toBe('none')
  await page.emulateMedia({reducedMotion:'no-preference',forcedColors:'active'})
  await expect.poll(indicator).toBe('none')
})

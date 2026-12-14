import {test,expect} from '@playwright/test'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Tabs,GlassTabs,GlassSegmentedControl,GlassButtonGroup,GlassDock} from '@caskstack/fjord-react'

const items=['Mail','Campaigns'].map(label=>({label,content:label,value:label,href:'#'+label}))
const fixture=renderToStaticMarkup(h('main',{'data-fjord-material':'glass'},
  h(Tabs,{items,label:'Regular'}),
  h(GlassTabs,{items,label:'Liquid'}),
  h(GlassSegmentedControl,{options:items,defaultValue:'Mail',label:'Choice'}),
  h(GlassButtonGroup,{'aria-label':'Actions'},h('button',{'aria-pressed':true},'Mail'),h('button',null,'Campaigns')),
  h(GlassDock,{items,current:'#Mail',label:'Views'}),
))

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css">'+fixture)
})

test('single selection rails share translucent edges, contrast cues and a CSS-only fallback',async ({page})=>{
  const rails=page.locator('[role=tablist],.fj-segments,[role=group],.fj-glass-dock')
  await expect(rails).toHaveCount(5)
  for(const mode of ['light','dark']){
    await page.locator('main').evaluate((el,m)=>el.dataset.fjordMode=m,mode)
    const results=await rails.evaluateAll(nodes=>nodes.map(el=>{
      const active=el.querySelector('[aria-selected=true], [aria-pressed=true], input:checked + span, [aria-current]')
      const lens=getComputedStyle(el,'::after')
      return {
        reflection:lens.backgroundImage,
        tint:lens.backgroundColor,
        shadow:lens.boxShadow,
        filter:lens.backdropFilter,
        cue:getComputedStyle(active).textDecorationLine,
        textMatches:getComputedStyle(active).color===getComputedStyle(el).color,
      }
    }))
    for(const result of results){
      expect(result.reflection.match(/radial-gradient/g)).toHaveLength(4)
      expect(result.tint).toMatch(/0\.46/)
      expect(result.shadow).toContain('inset')
      expect(result.filter).toContain('saturate')
      expect(result.cue).toBe('underline')
      expect(result.textMatches).toBe(true)
    }
  }
})

test('dock follows one current destination in RTL and falls back for ambiguous or quiet states',async ({page})=>{
  const dock=page.getByRole('navigation',{name:'Views'})
  const content=()=>dock.evaluate(el=>getComputedStyle(el,'::after').content)
  await dock.evaluate(el=>{
    el.dir='rtl'
    el.firstElementChild.ariaCurrent='false'
    el.lastElementChild.ariaCurrent='page'
  })
  await expect.poll(()=>dock.evaluate(el=>{
    const s=getComputedStyle(el,'::after')
    const active=el.lastElementChild.getBoundingClientRect()
    return Math.max(Math.abs(parseFloat(s.left)-active.left+el.getBoundingClientRect().left+el.clientLeft),
      Math.abs(parseFloat(s.width)-active.width))
  })).toBeLessThan(1)
  await dock.evaluate(el=>el.firstElementChild.ariaCurrent='page')
  await expect.poll(content).toBe('none')
  await dock.evaluate(el=>el.firstElementChild.removeAttribute('aria-current'))
  await expect.poll(content).not.toBe('none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(content).toBe('none')
  await expect(dock.locator('[aria-current=page]')).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)')
})

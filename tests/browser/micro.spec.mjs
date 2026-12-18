import {test,expect} from '@playwright/test'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const ease='cubic-bezier(0.23, 1, 0.32, 1)'
const quiet=[['system',{reducedMotion:true}],['none',{attrs:'data-fjord-motion="none"'}],['reduced',{attrs:'data-fjord-motion="reduced"'}],
  ['none on html',{root:'data-fjord-motion="none"'}],['reduced on html',{root:'data-fjord-motion="reduced"'}]]

let bundle
async function mount(page,{attrs='',root='',reducedMotion=false}={}) {
  bundle ??= (await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {HoldButton,SlideToConfirm,RollingNumber,Slider,RangeSlider,Switch,Checkbox,Tabs,Skeleton} from './packages/react/src/index.tsx'
      const tabs=[{label:'Overview',content:'Overview pane'},{label:'A much longer tab',content:'Activity pane'},{label:'Files',content:'Files pane'}]
      function App(){
        const [count,setCount]=useState(1280)
        const [busy,setBusy]=useState(true)
        const [log,setLog]=useState([])
        const note=text=>setLog(now=>[...now,text])
        window.app={setCount,setBusy,log:()=>log}
        window.log=log
        return <>
          <HoldButton holdMs={600} tone="danger" onConfirm={()=>note('held')}>Hold to delete</HoldButton>
          <HoldButton variant="secondary" tone="danger" onConfirm={()=>{}}>Hold to archive</HoldButton>
          <div style={{width:300}}><SlideToConfirm label="Slide to send" onConfirm={()=>note('slid')} /></div>
          <p>Total <RollingNumber value={count} locales="en-US" /></p>
          <div style={{width:300}}><Slider label="Volume" defaultValue={50} /></div>
          <div style={{width:300}}><RangeSlider label="Price" defaultValue={[20,80]} /></div>
          <Switch label="Alerts" />
          <Checkbox label="Remember me" className="fj-check" />
          <Checkbox label="Plain box" />
          <Checkbox label="Glass box" material="glass" />
          <Tabs items={tabs} />
          <div className="fj-skeleton-morph" aria-busy={busy} id="morph">
            <Skeleton style={{width:'12rem',height:'3rem'}} />
            <p style={{margin:0}}>Loaded content that is a little wider than the skeleton</p>
          </div>
          <output id="log">{log.join(' ')}</output>
        </>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })).outputFiles[0].text
  await page.setViewportSize({width:420,height:900})
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html lang="en" '+root+'><title>Micro</title><link rel="stylesheet" href="/packages/css/style.css"><body style="margin:16px"><main '+attrs+'></main></body></html>')
  await page.addScriptTag({content:bundle})
  await expect(page.getByRole('slider',{name:'Slide to send'})).toBeVisible()
}
async function slow(page,rate=.1) {
  const session = await page.context().newCDPSession(page)
  await session.send('Animation.enable')
  await session.send('Animation.setPlaybackRate',{playbackRate:rate})
  return ()=>session.send('Animation.setPlaybackRate',{playbackRate:1})
}
const runs=(locator,pseudo)=>locator.evaluate((el,pseudo)=>el.getAnimations({subtree:true})
  .filter(a=>!pseudo||a.effect.pseudoElement===pseudo)
  .map(a=>[a.transitionProperty,a.effect.getTiming().duration,a.effect.getTiming().easing]),pseudo)
const log=page=>page.locator('#log')

test('holding the button fills it for the hold time, an early release cancels and Enter holds too',async ({page})=>{
  await mount(page)
  const button=page.getByRole('button',{name:'Hold to delete'})
  const fill=button.locator('.fj-hold-fill')
  await expect(button).toHaveAttribute('aria-describedby',/.+/)
  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveAttribute('data-state','holding')
  expect(await runs(fill)).toEqual([['clip-path',600,'linear']])
  await page.waitForTimeout(150)
  const restore=await slow(page,.05)
  await page.mouse.up()
  await expect(button).toHaveAttribute('data-state','idle')
  await expect(page.getByRole('status').filter({hasText:'Released early'})).toHaveCount(1)
  const retreat=await runs(fill)
  expect(retreat.map(r=>r[0])).toEqual(['clip-path'])
  expect(retreat[0][1]).toBeLessThan(300)
  expect(retreat[0][2]).toBe(ease)
  await restore()
  await page.waitForTimeout(700)
  await expect(log(page)).toHaveText('')

  await page.mouse.down()
  await expect(log(page)).toHaveText('held')
  await expect(button).toHaveAttribute('data-state','done')
  await page.mouse.up()
  await expect(fill).toHaveCSS('clip-path','inset(0px 100% 0px 0px)')

  await button.focus()
  await page.keyboard.down('Enter')
  await expect(button).toHaveAttribute('data-state','holding')
  await expect(log(page)).toHaveText('held held')
  await page.keyboard.up('Enter')
  await expect(page.getByRole('status').filter({hasText:'Confirmed'})).toHaveCount(1)
  // A quick tap does nothing but a press; it never confirms.
  await button.click()
  await page.waitForTimeout(700)
  await expect(log(page)).toHaveText('held held')
})

test('dragging the slide thumb to the end confirms and a short drag springs back',async ({page})=>{
  await mount(page)
  const thumb=page.getByRole('slider',{name:'Slide to send'})
  const track=page.locator('.fj-slide')
  const box=await thumb.boundingBox()
  const rail=await track.boundingBox()
  const y=box.y+box.height/2
  await page.mouse.move(box.x+box.width/2,y)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width/2+80,y,{steps:4})
  await expect(track).toHaveAttribute('data-state','dragging')
  const now=Number(await thumb.getAttribute('aria-valuenow'))
  expect(now).toBeGreaterThan(20)
  expect(now).toBeLessThan(60)
  expect(await runs(track)).toEqual([])
  const restore=await slow(page)
  await page.mouse.up()
  await expect(track).toHaveAttribute('data-state','settling')
  await expect(thumb).toHaveAttribute('aria-valuenow','0')
  const back=await runs(track.locator('.fj-slide-thumb'))
  expect(back.map(r=>r[0])).toContain('left')
  for (const [,duration,easing] of back) {
    expect(duration).toBeLessThan(300)
    expect(easing).toBe('cubic-bezier(0.3, 1.45, 0.55, 1)')
  }
  await restore()
  await expect.poll(()=>runs(track)).toEqual([])

  await page.mouse.move(box.x+box.width/2,y)
  await page.mouse.down()
  await page.mouse.move(rail.x+rail.width+40,y,{steps:6})
  await page.mouse.up()
  await expect(log(page)).toHaveText('slid')
  await expect(thumb).toHaveAttribute('aria-valuetext','Confirmed')
  await expect(page.getByRole('status').filter({hasText:'Confirmed'})).toHaveCount(1)
  const end=await thumb.boundingBox()
  expect(end.x+end.width).toBeCloseTo(rail.x+rail.width-4,0)
})

test('the slide thumb steps with arrow keys, eases without overshoot and confirms with Enter',async ({page})=>{
  await mount(page)
  const thumb=page.getByRole('slider',{name:'Slide to send'})
  await thumb.focus()
  await expect(thumb).toHaveCSS('outline-style','solid')
  const restore=await slow(page)
  await page.keyboard.press('ArrowRight')
  await expect(thumb).toHaveAttribute('aria-valuenow','25')
  const step=await runs(thumb)
  expect(step.map(r=>r[0])).toEqual(['left'])
  expect(step[0][2]).toBe(ease)
  await restore()
  await page.keyboard.press('Escape')
  await expect(thumb).toHaveAttribute('aria-valuenow','0')
  await page.keyboard.press('Enter')
  await expect(log(page)).toHaveText('slid')
})

test('rolling digits travel to the new value and settle on it',async ({page})=>{
  await mount(page)
  const number=page.locator('.fj-rolling')
  const columns=number.locator('.fj-roll > span')
  await expect(number.locator('.fj-micro-sr')).toHaveText('1,280')
  await expect(number).toHaveCSS('font-variant-numeric','tabular-nums')
  const restore=await slow(page)
  await page.evaluate(()=>window.app.setCount(1417))
  await expect(number.locator('.fj-micro-sr')).toHaveText('1,417')
  const moving=await runs(number)
  expect(moving.length).toBeGreaterThan(0)
  for (const [property,duration,easing] of moving) {
    expect(property).toBe('translate')
    expect(duration).toBeLessThan(300)
    expect(easing).toBe(ease)
  }
  await restore()
  await expect.poll(()=>runs(number)).toEqual([])
  const height=await columns.first().evaluate(el=>el.firstElementChild.getBoundingClientRect().height)
  const shown=await columns.evaluateAll((list,height)=>list.map(el=>Math.round(-parseFloat(getComputedStyle(el).translate.split(' ')[1])/height)),height)
  expect(shown.join('')).toBe('1417')
  // Each column clips to one digit.
  const clip=await number.locator('.fj-roll').first().boundingBox()
  expect(clip.height).toBeCloseTo(height,0)
})

test('sliders stretch past their ends while dragged and spring back on release',async ({page})=>{
  await mount(page)
  const input=page.getByRole('slider',{name:'Volume'})
  const box=await input.boundingBox()
  const y=box.y+box.height/2
  await page.mouse.move(box.x+box.width/2,y)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width+120,y,{steps:6})
  await expect(input).toHaveAttribute('data-fj-overdrag','')
  await expect(input).toHaveValue('100')
  const pulled=await input.evaluate(el=>parseFloat(getComputedStyle(el).translate))
  expect(pulled).toBeGreaterThan(4)
  expect(pulled).toBeLessThanOrEqual(10)
  const restore=await slow(page)
  await page.mouse.up()
  await expect(input).not.toHaveAttribute('data-fj-overdrag','')
  const settle=await runs(input)
  expect(settle.map(r=>r[0]).sort()).toEqual(['scale','translate'])
  for (const [,duration] of settle) expect(duration).toBeLessThan(300)
  await restore()
  await expect.poll(()=>input.evaluate(el=>getComputedStyle(el).translate)).toBe('none')

  const low=page.getByRole('slider',{name:'Price minimum'})
  const rail=page.locator('.fj-interval > div')
  const lowBox=await low.boundingBox()
  await page.mouse.move(lowBox.x+lowBox.width*.2,lowBox.y+lowBox.height/2)
  await page.mouse.down()
  await page.mouse.move(lowBox.x-150,lowBox.y+lowBox.height/2,{steps:6})
  await expect(rail).toHaveAttribute('data-fj-overdrag','')
  expect(await rail.evaluate(el=>parseFloat(getComputedStyle(el).translate))).toBeLessThan(-4)
  await page.mouse.up()
  await expect(rail).not.toHaveAttribute('data-fj-overdrag','')
})

test('a pressed switch thumb stretches toward its travel inside its track',async ({page})=>{
  await mount(page)
  const toggle=page.getByRole('switch',{name:'Alerts'})
  const knob=()=>toggle.evaluate(el=>{
    const m=new DOMMatrix(getComputedStyle(el,'::before').transform)
    return [m.a,m.d,m.e]
  })
  await toggle.hover()
  await page.mouse.down()
  await expect.poll(knob).toEqual([1.3,0.9,0])
  const track=await toggle.boundingBox()
  const thumb=await toggle.evaluate(el=>parseFloat(getComputedStyle(el,'::before').width))
  expect(thumb*1.3).toBeLessThan(track.width)
  await page.mouse.up()
  await expect(toggle).toBeChecked()
  await expect.poll(knob).toEqual([1,1,20])
  await page.mouse.down()
  const [a,,e]=await expect.poll(knob).toEqual([1.3,0.9,expect.any(Number)]).then(()=>knob())
  // The right edge stays where the checked thumb ends.
  expect(e+thumb*a).toBeCloseTo(20+thumb,0)
  await page.mouse.up()
})

test('a trailing layer follows the tab underline and meets it at rest',async ({page})=>{
  await mount(page)
  const list=page.getByRole('tablist')
  const layers=()=>list.evaluate(el=>{
    const a=getComputedStyle(el,'::before'),b=getComputedStyle(el,'::after')
    return {front:parseFloat(a.left),back:parseFloat(b.left),width:[parseFloat(a.width),parseFloat(b.width)],height:b.height,
      after:el.getAnimations({subtree:true}).filter(x=>x.effect.pseudoElement==='::after').map(x=>[x.transitionProperty,x.effect.getTiming().duration,x.effect.getTiming().easing])}
  })
  const rest=await layers()
  expect(rest.back).toBeCloseTo(rest.front,0)
  expect(rest.height).toBe('3px')
  const restore=await slow(page)
  await page.getByRole('tab',{name:'Files'}).click()
  await page.waitForTimeout(400)
  const moving=await layers()
  expect(moving.after.map(r=>r[0]).sort()).toEqual(['left','width'])
  for (const [,duration,easing] of moving.after) {
    expect(duration).toBeLessThan(300)
    expect(easing).toBe(ease)
  }
  expect(moving.back).toBeLessThan(moving.front)
  await restore()
  await expect.poll(async ()=>(await layers()).after).toEqual([])
  const done=await layers()
  expect(done.back).toBeCloseTo(done.front,0)
  expect(done.width[1]).toBeCloseTo(done.width[0],0)

  await page.locator('main').evaluate(el=>{ el.dataset.fjordPreset='contrast' })
  expect(await list.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none')
  await page.locator('main').evaluate(el=>{ delete el.dataset.fjordPreset; el.dataset.fjordMaterial='glass' })
  // Glass keeps its own travelling pick on ::after.
  expect(await list.evaluate(el=>getComputedStyle(el,'::after').height)).not.toBe('3px')
})

test('content cross-fades in over its skeleton without moving what follows',async ({page})=>{
  await mount(page)
  const morph=page.locator('#morph')
  const next=page.locator('#log')
  const before=[await morph.boundingBox(),await next.boundingBox()]
  await expect(morph.locator('p')).toHaveCSS('visibility','hidden')
  const restore=await slow(page)
  await page.evaluate(()=>window.app.setBusy(false))
  const fading=await runs(morph)
  expect(fading.map(r=>r[0])).toContain('opacity')
  for (const [,duration,easing] of fading) {
    expect(duration).toBeLessThan(300)
    expect(easing).toBe(ease)
  }
  expect(fading.length).toBeGreaterThanOrEqual(2)
  await restore()
  await expect.poll(()=>runs(morph)).toEqual([])
  await expect(morph.locator('p')).toHaveCSS('opacity','1')
  await expect(morph.locator('.fj-skeleton')).toHaveCSS('visibility','hidden')
  const after=[await morph.boundingBox(),await next.boundingBox()]
  expect(after[0].height).toBeCloseTo(before[0].height,0)
  expect(after[1].y).toBeCloseTo(before[1].y,0)
})

test('an opted-in checkbox draws its check; plain and glass checkboxes keep their own style',async ({page})=>{
  await mount(page)
  const box=page.getByRole('checkbox',{name:'Remember me'})
  const draw=()=>box.evaluate(el=>getComputedStyle(el,'::before').getPropertyValue('--fj-draw'))
  await expect(box).toHaveCSS('appearance','none')
  expect(await draw()).toBe('0%')
  const restore=await slow(page)
  await box.check()
  const runsNow=await runs(box,'::before')
  expect(runsNow.map(r=>r[0])).toEqual(['--fj-draw'])
  expect(runsNow[0][1]).toBeLessThan(300)
  await expect.poll(async ()=>parseFloat(await draw())).toBeGreaterThan(0)
  expect(parseFloat(await draw())).toBeLessThan(100)
  await restore()
  await expect.poll(draw).toBe('100%')
  await expect(box).toHaveCSS('background-color',await page.evaluate(()=>{
    const probe=document.createElement('i')
    probe.style.color='var(--fj-primary)'
    document.body.append(probe)
    const color=getComputedStyle(probe).color
    probe.remove()
    return color
  }))
  await expect(page.getByRole('checkbox',{name:'Plain box'})).toHaveCSS('appearance','auto')
  const glass=page.getByRole('checkbox',{name:'Glass box'})
  expect(await glass.evaluate(el=>getComputedStyle(el,'::before').maskImage)).toBe('none')
})

for (const [name,options] of quiet) {
  test('micro-interactions change state without movement under the '+name+' setting',async ({page})=>{
    await mount(page,options)
    const all=()=>page.evaluate(()=>document.getAnimations().map(a=>(a.transitionProperty||a.animationName)+(a.effect.pseudoElement||'')).filter(n=>!['fj-pulse','background-color','color'].includes(n)))
    // The skeleton pulse is the existing loading animation. The reduced
    // setting keeps short color fades on some controls; neither moves anything.
    expect(await all()).toEqual([])

    const button=page.getByRole('button',{name:'Hold to delete'})
    await button.hover()
    await page.mouse.down()
    await expect(button).toHaveAttribute('data-state','holding')
    // The fill steps with the hold instead of sweeping, and fills only once confirmed.
    expect(await button.locator('.fj-hold-fill').evaluate(el=>getComputedStyle(el).clipPath)).not.toBe('inset(0px)')
    expect(await all()).toEqual([])
    await expect(button).toHaveAttribute('data-state','done')
    await expect(button.locator('.fj-hold-fill')).toHaveCSS('clip-path','inset(0px)')
    await expect(log(page)).toHaveText('held')
    await page.mouse.up()

    const thumb=page.getByRole('slider',{name:'Slide to send'})
    await thumb.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Escape')
    expect(await all()).toEqual([])

    await page.evaluate(()=>window.app.setCount(1417))
    // React renders the new value asynchronously; wait for it, then check nothing moved.
    const columns=page.locator('.fj-roll > span')
    const height=await columns.first().evaluate(el=>el.firstElementChild.getBoundingClientRect().height)
    await expect.poll(()=>columns.evaluateAll((list,height)=>list.map(el=>Math.round(-parseFloat(getComputedStyle(el).translate.split(' ')[1]||0)/height)).join(''),height)).toBe('1417')
    expect(await all()).toEqual([])

    const input=page.getByRole('slider',{name:'Volume'})
    const box=await input.boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width+120,box.y+box.height/2,{steps:4})
    await expect(input).not.toHaveAttribute('data-fj-overdrag','')
    expect(await input.evaluate(el=>getComputedStyle(el).translate)).toBe('none')
    await page.mouse.up()

    const toggle=page.getByRole('switch',{name:'Alerts'})
    await toggle.hover()
    await page.mouse.down()
    expect(await toggle.evaluate(el=>getComputedStyle(el,'::before').transform)).toBe('none')
    await page.mouse.up()

    await page.getByRole('checkbox',{name:'Remember me'}).check()
    expect(await page.getByRole('checkbox',{name:'Remember me'}).evaluate(el=>getComputedStyle(el,'::before').getPropertyValue('--fj-draw'))).toBe('100%')

    await page.getByRole('tab',{name:'Files'}).click()
    expect(await page.getByRole('tablist').evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none')

    await page.evaluate(()=>window.app.setBusy(false))
    await expect(page.locator('#morph p')).toHaveCSS('opacity','1')
    expect(await all()).toEqual([])
  })
}

test('the micro-interaction fixture has no axe violations',async ({page})=>{
  await mount(page)
  await page.addScriptTag({path:axe})
  const violations=await page.evaluate(async ()=>(await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}))
    .violations.map(v=>v.id+': '+v.nodes.map(n=>n.target+' '+n.failureSummary).join(', ')))
  expect(violations).toEqual([])
})

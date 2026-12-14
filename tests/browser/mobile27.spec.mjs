import {test,expect} from '@playwright/test'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Scheduler} from '@caskstack/fjord-react'

test.use({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true})
test.beforeEach(async ({page})=>{await page.goto('/packages/css/style.css')})

test('matching lenses share a bevel without sharing live filter state',async ({page})=>{
  const result=await page.evaluate(async ()=>{
    const {mountLiquidGlass}=await import('/packages/glass/dist/index.js')
    document.body.innerHTML='<button style="width:120px;height:44px;border-radius:22px">Save</button>'.repeat(24)
    let maps=0
    const encode=HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.toDataURL=function(...args){maps++; return encode.apply(this,args)}
    const buttons=[...document.querySelectorAll('button')]
    const handles=buttons.map(el=>mountLiquidGlass(el))
    await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame)
    const initial=maps
    const ids=new Set(buttons.map(el=>el.style.getPropertyValue('--fj-lens')))
    buttons[0].style.borderRadius='6px'
    buttons[1].style.setProperty('--fj-glass-ior','1.7')
    buttons[2].style.setProperty('--fj-glass-depth','.7')
    await new Promise(requestAnimationFrame)
    const changed=maps
    // Fill the cache with different widths, then revisit the original shape.
    for(let i=3;i<19;i++)buttons[i].style.width=(140+i)+'px'
    await new Promise(requestAnimationFrame)
    buttons[3].style.width='120px'
    await new Promise(requestAnimationFrame)
    const evicted=maps-changed
    handles.forEach(h=>h.destroy())
    return {initial,changed,evicted,filters:ids.size,remaining:document.querySelectorAll('filter').length}
  })
  expect(result).toEqual({initial:1,changed:3,evicted:17,filters:24,remaining:0})
})

test('high density WebGL caps large surfaces and coalesces a burst of pointer events',async ({page})=>{
  const metrics=await page.evaluate(async ()=>{
    const {mountGlass}=await import('/packages/glass/dist/index.js')
    document.body.innerHTML='<canvas style="width:390px;height:844px"></canvas>'
    const canvas=document.querySelector('canvas')
    const gl=canvas.getContext('webgl2')
    let draws=0
    const draw=gl.drawArrays.bind(gl)
    gl.drawArrays=(...args)=>{draws++;draw(...args)}
    const handle=mountGlass(canvas,document.createElement('canvas'))
    const frame=()=>new Promise(requestAnimationFrame)
    await frame(); await frame()
    const pixels=canvas.width*canvas.height
    const move=x=>canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:10}))
    draws=0
    for(let x=0;x<30;x++)move(x)
    await frame()
    const burst=draws
    canvas.style.height='44px'
    handle.refresh()
    const small=[canvas.width,canvas.height]
    await frame();await frame()
    draws=0
    move(80)
    handle.destroy()
    await frame()
    return {pixels,burst,small,late:draws}
  })
  expect(metrics.pixels).toBe(696*1506)
  expect(metrics).toMatchObject({burst:1,small:[780,88],late:0})
})

test('standalone scheduler adapts to the container in either direction',async ({page})=>{
  const markup=renderToStaticMarkup(createElement(Scheduler,{defaultDate:'2027-01-04',defaultView:'week'}))
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-material="glass">${markup}</main>`)
  for(const [width,columns] of [[350,4],[240,2]]) for(const dir of ['ltr','rtl']){
    const main=page.locator('main')
    await main.evaluate((el,[width,dir])=>{el.style.width=width+'px';el.dir=dir},[width,dir])
    const boxes=await main.locator('.fj-cal-actions.fj-pane button').evaluateAll(els=>els.map(el=>[el.offsetTop,el.offsetWidth,el.offsetHeight]))
    expect(new Set(boxes.slice(0,4).map(b=>b[0])).size).toBe(4/columns)
    expect(boxes[4][1]).toBeGreaterThan(width-20)
    expect(boxes.every(b=>b[2]>=44)).toBe(true)
    expect(await main.evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('touch editing stays reachable after rotating to a short viewport',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/dist/docs/index.html#schedule')
  const demo=page.getByRole('region',{name:'Campaign schedule'})
  await demo.getByRole('button',{name:'Add event'}).tap()
  const editor=page.getByRole('dialog',{name:'Add event'})
  await editor.getByLabel('Title').fill('Mobile preview')
  await page.setViewportSize({width:720,height:320})
  await expect(editor).toBeVisible()
  expect(await editor.evaluate(el=>el.offsetHeight)).toBeLessThanOrEqual(288)
  expect(await editor.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0)
  await editor.getByRole('button',{name:'Save event'}).tap()
  await expect(editor).toBeHidden()
  await page.setViewportSize({width:320,height:720})
  await expect(demo.getByRole('button',{name:/Mobile preview/})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
})

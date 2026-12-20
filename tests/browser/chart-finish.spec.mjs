import {test,expect} from '@playwright/test'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'

const months = ['Jan','Feb','Mar','Apr','May','Jun']
const pair = [{name:'Tasting room',values:[58,76,65,112,107,139]},{name:'Online',values:[82,70,103,86,118,96]}]
const config = (kind,extra) => ({kind,title:'Orders',labels:months,series:pair,...extra})

async function mount(page,props,{attrs='',root='',reducedMotion,forcedColors}={}) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {Chart} from './packages/charts/src/index.tsx'
      import {BarChart,LineChart} from './packages/react/src/charts.tsx'
      import {DonutChart} from './packages/react/src/analytics.tsx'
      const data = [{label:'Email',value:72},{label:'SMS',value:-28}]
      function App(){
        const [props,setProps] = useState(window.chartProps)
        window.setChart = next=>setProps(now=>({...now,...next}))
        return props.older ? <>
          <BarChart title="Channel sales" data={data}/>
          <LineChart title="Outreach" data={data}/>
          <DonutChart label="Audience" data={data.map(d=>({...d,value:Math.abs(d.value)}))}/>
        </> : <Chart {...props}/>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })
  await page.setViewportSize({width:720,height:900})
  await page.emulateMedia({reducedMotion:reducedMotion ? 'reduce' : 'no-preference',forcedColors:forcedColors ? 'active' : 'none'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html '+root+'><link rel="stylesheet" href="/packages/css/style.css"><main '+attrs+'></main>')
  await page.evaluate(props=>{ window.chartProps = props },props)
  await page.addScriptTag({content:outputFiles[0].text})
  await page.locator('main figure').first().waitFor()
}

const motion = page => page.locator('main svg').first().evaluate(svg => {
  const running = svg.getAnimations({subtree:true})
  return {
    entry:[...new Set(running.map(a=>a.animationName).filter(Boolean))].sort(),
    longest:Math.max(0,...running.filter(a=>a.animationName).map(a=>a.effect.getComputedTiming().endTime)),
    transitions:[...new Set(running.map(a=>a.transitionProperty).filter(Boolean))].sort(),
  }
})
const finish = page => page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()))
const slow = 'style="--fj-motion-time:20s"'
// Click and sample inside the page. A busy runner can skip every frame
// between the initial style and removal of the ghost after 300ms.
const toggleSeries = async selector => {
  [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Online')).click()
  await Promise.resolve()
  let group = document.querySelector(selector)
  for (let i=0; i<20 && !group; i++) {
    await new Promise(resolve=>requestAnimationFrame(resolve))
    group = document.querySelector(selector)
  }
  if (!group) return null
  const animations = group.getAnimations()
  const fade = animations.find(a=>a.transitionProperty==='opacity')
  const state = fade?.playState
  if (fade) fade.currentTime = fade.effect.getComputedTiming().endTime/2
  return {
    pointer:group.getAttribute('pointer-events'),
    blue:group.querySelectorAll('[fill="#087dba"],[stroke="#087dba"]').length,
    paths:[...group.querySelectorAll('path')].map(p=>p.getAttribute('d')),
    transitions:animations.map(a=>a.transitionProperty),
    entry:[...new Set(document.querySelector('main svg').getAnimations({subtree:true}).map(a=>a.animationName).filter(Boolean))],
    state,
    endpoints:fade?.effect.getKeyframes().map(frame=>Number(frame.opacity)),
    opacity:Number(getComputedStyle(group).opacity),
  }
}

async function download(page,format) {
  const [file] = await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download '+format+' for Orders'}).click()])
  return readFile(await file.path())
}

test('entries end within 300ms at the longest motion time, staggers included',async ({page})=>{
  // The tempo is far above the ceiling, so the token sits at its 280ms maximum.
  await mount(page,{config:config('area')},{root:'data-fjord-motion="spring" style="--fj-tempo:2s"'})
  const kinds = ['area','stacked-area','sparkline','grouped-bar','stacked-bar','combo','heatmap']
  const twelve = Array.from({length:12},(_,i)=>'M'+i)
  for (const kind of kinds) for (const labels of [months,twelve]) {
    const series = pair.map(s=>({...s,values:labels.map((_,i)=>s.values[i % 6])}))
    // Pass through another kind so each case mounts afresh and enters.
    await page.evaluate(config=>window.setChart({config}),{kind:'gauge',title:'Orders',labels:['Renewed'],series:[{name:'Value',values:[84]}]})
    await page.locator('figure[data-fjord-chart="gauge"] svg').waitFor()
    await page.evaluate(config=>window.setChart({config}),config(kind,{labels,series}))
    await page.locator(`figure[data-fjord-chart="${kind}"] svg`).waitFor()
    const {entry,longest} = await motion(page)
    expect(entry.length,kind).toBeGreaterThan(0)
    expect(longest,kind).toBeGreaterThan(150)
    expect(longest,kind).toBeLessThanOrEqual(300)
    await finish(page)
  }
  await page.evaluate(()=>window.setChart({older:true}))
  await page.locator('.fj-donut-wheel').waitFor()
  const older = await page.evaluate(()=>document.getAnimations().filter(a=>a.animationName).map(a=>a.effect.getComputedTiming().endTime))
  expect(older.length).toBeGreaterThan(0)
  expect(Math.max(...older)).toBeLessThanOrEqual(300)
})

test('a series hidden from the legend fades out and a returning series fades in',async ({page})=>{
  for (const kind of ['grouped-bar','area','radar']) {
    await mount(page,{config:config(kind)},{attrs:slow})
    await finish(page)
    // The fade lasts under 300ms, so it is observed inside the page in one go.
    const seen = await page.evaluate(toggleSeries,'svg .fj-chart-ghost')
    expect(seen,kind).not.toBeNull()
    // The copy draws the leaving series only, takes no pointer input and runs no entry.
    expect(seen.pointer).toBe('none')
    expect(seen.blue,kind).toBe(0)
    expect(seen.transitions).toEqual(['opacity'])
    expect(seen.state).toBe('running')
    expect(seen.endpoints).toEqual([1,0])
    expect(seen.opacity).toBeGreaterThan(0)
    expect(seen.opacity).toBeLessThan(1)
    expect(seen.entry,kind).toEqual([])
    // A radar copy is the leaving outline itself, one point per spoke, not a cartesian area.
    if (kind === 'radar') {
      expect(seen.paths).toHaveLength(1)
      expect(seen.paths[0]).toMatch(/^M[\d. ]+(L[\d. ]+){5}Z$/)
    }
    await expect(page.getByRole('button',{name:'Online'})).toHaveAttribute('aria-pressed','false')
    const ghost = page.locator('svg .fj-chart-ghost')
    await expect(ghost).toHaveCount(0)
    const back = await page.evaluate(toggleSeries,'svg g[data-fj-return]')
    await expect(page.locator('svg g[data-fj-return]')).toHaveCount(1)
    expect(back.transitions).toContain('opacity')
    expect(back.state).toBe('running')
    expect(back.endpoints).toEqual([0,1])
    expect(back.opacity).toBeGreaterThan(0)
    expect(back.opacity).toBeLessThan(1)
  }
})

test('the exit fade is short at the default motion time and stays out of downloads',async ({page})=>{
  await mount(page,{config:config('grouped-bar')})
  await finish(page)
  const [file,end] = await Promise.all([page.waitForEvent('download'),page.evaluate(async ()=>{
    [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Online')).click()
    let ghost = null
    for (let i = 0; i < 20 && !ghost?.getAnimations().length; i++) {
      await new Promise(resolve=>requestAnimationFrame(resolve))
      ghost = document.querySelector('svg .fj-chart-ghost')
    }
    const fade = ghost.getAnimations()[0].effect.getComputedTiming().endTime
    // A download taken during the fade leaves the hidden series out.
    document.querySelector('button[aria-label^="Download SVG"]').click()
    return fade
  })])
  expect(end).toBeGreaterThan(100)
  expect(end).toBeLessThan(300)
  const svg = (await readFile(await file.path())).toString()
  expect(svg).not.toContain('fj-chart-ghost')
  expect(svg).not.toContain('#cb571b')
  await expect(page.locator('svg .fj-chart-ghost')).toHaveCount(0,{timeout:1000})
})

for (const [name,options] of [['the system preference',{reducedMotion:true}],
  ['data-fjord-motion=none on html',{root:'data-fjord-motion="none"'}],['data-fjord-motion=reduced',{attrs:'data-fjord-motion="reduced"'}]]) {
  test(`legend changes are instant under ${name}`,async ({page})=>{
    await mount(page,{config:config('grouped-bar')},options)
    await page.getByRole('button',{name:'Online'}).click()
    await expect(page.getByRole('button',{name:'Online'})).toHaveAttribute('aria-pressed','false')
    await expect(page.locator('svg .fj-chart-ghost')).toHaveCount(0)
    expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
    await page.getByRole('button',{name:'Online'}).click()
    await expect(page.locator('svg g[data-fj-return]')).toHaveCount(1)
    expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
    await expect(page.locator('svg g[data-fj-return]')).toHaveCSS('opacity','1')
  })
}

test('pattern fills mark series apart in the plot, the legend and downloads',async ({page})=>{
  await mount(page,{config:config('grouped-bar',{patterns:true})})
  const groups = page.locator('svg .fj-chart-grow')
  // The first series stays solid and the second is hatched.
  expect(await groups.nth(0).locator('rect').first().getAttribute('fill')).toBeNull()
  const fill = await groups.nth(1).locator('rect').first().getAttribute('fill')
  expect(fill).toMatch(/^url\(#.+-pattern-1\)$/)
  const tile = page.locator('.fj-chart-stage pattern.fj-chart-pat')
  await expect(tile).toHaveCount(1)
  expect(await tile.evaluate(el=>[el.id,el.getAttribute('patternUnits'),el.getAttribute('patternTransform')]))
    .toEqual([fill.slice(5,-1),'userSpaceOnUse','rotate(45)'])
  await expect(page.getByRole('button',{name:'Online'}).locator('svg.fj-chart-key pattern')).toHaveCount(1)
  await expect(page.getByRole('button',{name:'Tasting room'}).locator('svg')).toHaveCount(0)
  const file = (await download(page,'SVG')).toString()
  expect(file).toMatch(/<pattern [^>]*id="[^"]+-pattern-1"/)
  expect(file).toMatch(/fill: url\((&quot;)?#[^)&]+-pattern-1(&quot;)?\)/)

  await mount(page,{config:config('area',{series:[{...pair[0],pattern:'dots'},{...pair[1],pattern:'wavy'}]})})
  const areas = page.locator('svg path.fj-chart-fill')
  expect(await areas.nth(0).getAttribute('fill')).toMatch(/-pattern-0\)$/)
  await expect(page.locator('.fj-chart-stage pattern circle.fj-chart-ink')).toHaveCount(1)
  // An unknown pattern name falls back to the usual gradient.
  expect(await areas.nth(1).getAttribute('fill')).toMatch(/-area-1\)$/)

  await mount(page,{config:{kind:'waterfall',title:'Orders',labels:months,series:[{name:'Net',values:[5,-2,3,1,-1,2],pattern:'hatch'}]}})
  expect(await page.locator('svg rect.fj-chart-p').count()).toBe(6)
})

test('patterns stay under forced colors and the contrast preset, with system colours in forced colors',async ({page})=>{
  await mount(page,{config:config('grouped-bar',{patterns:true}),finish:'glow'},{forcedColors:true})
  const bar = page.locator('svg .fj-chart-grow').nth(1).locator('rect').first()
  await expect(bar).toHaveCSS('fill',/url\(/)
  const colors = await page.evaluate(()=>{
    const probe = document.createElement('span')
    document.body.append(probe)
    probe.style.color = 'Canvas'
    const canvas = getComputedStyle(probe).color
    probe.style.color = 'CanvasText'
    return [canvas,getComputedStyle(probe).color]
  })
  const tile = page.locator('.fj-chart-stage pattern.fj-chart-pat').first()
  expect(await tile.evaluate(el=>[getComputedStyle(el.children[0]).fill,getComputedStyle(el.children[1]).fill])).toEqual(colors)
  await mount(page,{config:config('grouped-bar',{patterns:true}),finish:'glow'},{attrs:'data-fjord-preset="contrast"'})
  await expect(page.locator('svg .fj-chart-grow').nth(1).locator('rect').first()).toHaveCSS('fill',/url\(.*-pattern-1/)
  await expect(page.locator('svg .fj-chart-grow').nth(0).locator('rect').first()).toHaveCSS('fill','rgb(8, 125, 186)')
})

test('the brush eases paths, points and bars between spans instead of jumping',async ({page})=>{
  await mount(page,{config:config('area'),brush:true},{attrs:slow})
  await finish(page)
  const line = page.locator('svg path.fj-chart-draw').first()
  await line.evaluate(el=>{ el.kept = true })
  const first = d => Number(/M\s*([\d.]+)/.exec(d)[1])
  const before = first(await line.getAttribute('d'))
  await page.getByRole('slider',{name:'Start of range shown in Orders'}).press('ArrowRight')
  const after = first(await line.getAttribute('d'))
  expect(after).toBeLessThan(before)
  expect((await motion(page)).transitions).toEqual(expect.arrayContaining(['d']))
  // Mid-change the path still sits near the old span.
  const now = first(await line.evaluate(el=>getComputedStyle(el).d.replace(/^path\("|"\)$/g,'')))
  expect(Math.abs(now - after)).toBeGreaterThan(5)
  await finish(page)
  expect(first(await line.evaluate(el=>getComputedStyle(el).d.replace(/^path\("|"\)$/g,'')))).toBeCloseTo(after,1)
  expect(await line.evaluate(el=>el.kept)).toBe(true)

  await mount(page,{config:config('grouped-bar'),brush:true},{attrs:slow})
  await finish(page)
  const bar = page.locator('svg .fj-chart-grow').first().locator('rect').nth(3)
  await bar.evaluate(el=>{ el.kept = true })
  await page.getByRole('slider',{name:'Start of range shown in Orders'}).press('ArrowRight')
  expect((await motion(page)).transitions).toEqual(expect.arrayContaining(['width','x']))
  expect((await motion(page)).entry).toEqual([])
  expect(await bar.evaluate(el=>el.kept)).toBe(true)
})

test('the brush narrows bar and combo charts and the readout follows the labels shown',async ({page})=>{
  for (const kind of ['grouped-bar','stacked-bar','combo']) {
    await mount(page,{config:config(kind),brush:true})
    const start = page.getByRole('slider',{name:'Start of range shown in Orders'})
    const inspect = page.getByRole('slider',{name:'Inspect Orders'})
    const readout = page.locator('.fj-chart-readout')
    await start.press('ArrowRight')
    await start.press('ArrowRight')
    await expect(start).toHaveAttribute('aria-valuetext','Mar')
    expect(await inspect.evaluate(el=>[el.min,el.max])).toEqual(['2','5'])
    await finish(page)
    const plot = page.locator('main svg').first()
    // Only labels in the span are drawn on the axis or offered to the pointer.
    expect(await plot.locator('text[y="285"]').allTextContents(),kind).toEqual(['Mar','Apr','May','Jun'])
    await expect(plot.locator('rect[fill=transparent]')).toHaveCount(4)
    await plot.locator('rect[fill=transparent]').first().hover()
    await expect(readout,kind).toHaveText('Mar · Tasting room 65 · Online 103')
    await expect(inspect).toHaveAttribute('aria-valuetext','Mar · Tasting room 65 · Online 103')
    await inspect.focus()
    await inspect.press('End')
    await expect(readout,kind).toHaveText('Jun · Tasting room 139 · Online 96')
    await page.getByRole('slider',{name:'End of range shown in Orders'}).press('ArrowLeft')
    await expect(readout,kind).toHaveText('Select a point or use the slider.')
    // The slider rests on the first label in the span, so the next step is the second.
    await inspect.press('ArrowRight')
    await expect(readout,kind).toHaveText('Apr · Tasting room 112 · Online 86')
    // Bars before the span lie left of the plot, behind its clip.
    await finish(page)
    const offscreen = await plot.locator('.fj-chart-grow').first().locator('rect').first()
      .evaluate(el=>el.x.baseVal.value + el.width.baseVal.value)
    expect(offscreen,kind).toBeLessThan(88)
    expect(await plot.locator('[clip-path]').count(),kind).toBe(1)
  }
})

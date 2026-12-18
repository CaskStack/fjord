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

// Names and total length of the entry animations, and of the transitions, running in the plot.
const motion = page => page.locator('main svg').first().evaluate(svg => {
  const running = svg.getAnimations({subtree:true})
  return {
    entry:[...new Set(running.map(a=>a.animationName).filter(Boolean))].sort(),
    longest:Math.max(0,...running.filter(a=>a.animationName).map(a=>a.effect.getComputedTiming().endTime)),
    transitions:[...new Set(running.map(a=>a.transitionProperty).filter(Boolean))].sort(),
  }
})
const settle = page => page.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{}))))
// Hold entries open so a test can act while the chart is still drawing.
const slow = 'style="--fj-motion-time:20s"'

test('each chart kind enters with its own motion and settles within 600ms',async ({page})=>{
  const expected = {
    area:['fj-chart-draw','fj-chart-fade'], 'stacked-area':['fj-chart-draw','fj-chart-fade'], sparkline:['fj-chart-draw'],
    'grouped-bar':['fj-chart-grow'], 'stacked-bar':['fj-chart-grow'], combo:['fj-chart-draw','fj-chart-fade','fj-chart-grow'],
    heatmap:['fj-chart-fade'],
  }
  await mount(page,{config:config('area')})
  for (const [kind,names] of Object.entries(expected)) {
    await page.evaluate(config=>window.setChart({config}),config(kind))
    await page.locator(`figure[data-fjord-chart="${kind}"] svg`).waitFor()
    const {entry,longest} = await motion(page)
    expect(entry,kind).toEqual(names)
    expect(longest,kind).toBeGreaterThan(200)
    expect(longest,kind).toBeLessThanOrEqual(600)
  }
  const single = {
    gauge:[['fj-chart-sweep'],['Renewed'],[84]], funnel:[['fj-chart-wide'],months,pair[0].values],
    waterfall:[['fj-chart-grow'],months,[280,76,24,-41,12,-9]], treemap:[['fj-chart-fade'],months,pair[0].values],
    scatter:[['fj-chart-fade'],months,null], sankey:[['fj-chart-fade'],['A → B','A → C','D → B'],[4,2,3]],
  }
  for (const [kind,[names,labels,values]] of Object.entries(single)) {
    await page.evaluate(config=>window.setChart({config}),{kind,title:'Orders',labels,series:values ? [{name:'Value',values}] : pair})
    await page.locator(`figure[data-fjord-chart="${kind}"] svg`).waitFor()
    const {entry,longest} = await motion(page)
    expect(entry,kind).toEqual(names)
    expect(longest,kind).toBeLessThanOrEqual(600)
  }
})

test('bars grow from the zero line and lines draw on from a full path',async ({page})=>{
  await mount(page,{config:config('grouped-bar',{series:[{name:'Net',values:[4,-2,3,-1,2,5]}]})},{attrs:slow})
  const bars = page.locator('svg .fj-chart-grow rect')
  const zero = await page.locator('svg line[stroke-opacity="0.55"]').evaluate(el=>el.getBoundingClientRect().y)
  // Early in the entry every bar is a sliver that touches the axis from its own side.
  for (const [i,side] of [[0,'bottom'],[1,'top']]) {
    const box = await bars.nth(i).evaluate(el=>{ const r = el.getBoundingClientRect(); return {top:r.top,bottom:r.bottom,height:r.height,full:el.height.baseVal.value} })
    expect(box.height).toBeLessThan(box.full / 2)
    expect(Math.abs(box[side] - zero)).toBeLessThan(1.5)
  }
  await expect(bars.first()).toHaveCSS('opacity','1')
  await page.evaluate(config=>window.setChart({config}),config('sparkline'))
  const line = page.locator('svg path.fj-chart-draw').first()
  await expect(line).toHaveAttribute('pathLength','1')
  expect(Number.parseFloat(await line.evaluate(el=>getComputedStyle(el).strokeDashoffset))).toBeGreaterThan(.2)
  await line.evaluate(el=>el.getAnimations().forEach(a=>a.finish()))
  await expect(line).toHaveCSS('stroke-dasharray','none')
})

for (const [name,options] of [['the system preference',{reducedMotion:true}],
  ['data-fjord-motion=reduced',{attrs:'data-fjord-motion="reduced"'}],['data-fjord-motion=none',{attrs:'data-fjord-motion="none"'}],
  ['data-fjord-motion=reduced on html',{root:'data-fjord-motion="reduced"'}],['data-fjord-motion=none on html',{root:'data-fjord-motion="none"'}]]) {
  test(`charts render the final state at once under ${name}`,async ({page})=>{
    await mount(page,{config:config('grouped-bar'),finish:'glow'},options)
    expect(await motion(page)).toEqual({entry:[],longest:0,transitions:[]})
    const bar = page.locator('svg .fj-chart-grow rect').first()
    expect(await bar.evaluate(el=>el.getBoundingClientRect().height / el.ownerSVGElement.getBoundingClientRect().height * 300 - el.height.baseVal.value)).toBeCloseTo(0,1)
    // Inspection and legend changes snap as well.
    await page.getByRole('slider',{name:'Inspect Orders'}).press('End')
    await page.getByRole('button',{name:'Online'}).click()
    expect(await motion(page)).toEqual({entry:[],longest:0,transitions:[]})
    await page.evaluate(config=>window.setChart({config}),config('area'))
    await page.locator('figure[data-fjord-chart=area] svg').waitFor()
    expect(await motion(page)).toEqual({entry:[],longest:0,transitions:[]})
    await page.evaluate(()=>window.setChart({older:true}))
    await page.locator('.fj-donut-wheel').waitFor()
    expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
  })
}

async function download(page,format) {
  const [file] = await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download '+format+' for Orders'}).click()])
  return readFile(await file.path())
}

test('SVG and PNG downloads taken during the entry show the fully drawn chart',async ({page})=>{
  for (const kind of ['grouped-bar','area']) {
    await mount(page,{config:config(kind)},{attrs:slow})
    // The chart is mid-entry: nothing has finished and the first mark is not yet drawn.
    expect((await motion(page)).entry.length,kind).toBeGreaterThan(0)
    const early = (await download(page,'SVG')).toString()
    const png = await download(page,'PNG')
    // The download ends the entry on screen too, so both files and the page agree.
    expect(await page.evaluate(()=>document.getAnimations().length),kind).toBe(0)
    const rested = (await download(page,'SVG')).toString()
    expect(early,kind).toBe(rested)
    expect(early,kind).not.toMatch(/stroke-dashoffset|transform:|[^-]opacity: 0;|animation|transition/)
    if (kind === 'area') expect(early).toMatch(/class="fj-chart-draw"[^>]*style="[^"]*stroke-dasharray: none/)
    // Decode the image and look at the marks themselves: the top of the tallest
    // bar, or the last point on the line, must be painted in the series color.
    const probe = await page.evaluate(async ({data,kind}) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const mark = kind === 'area' ? document.querySelectorAll('svg .fj-chart-seq')[0].lastElementChild
        : [...document.querySelectorAll('svg .fj-chart-grow')[0].children].at(-1)
      const x = kind === 'area' ? mark.cx.baseVal.value : mark.x.baseVal.value + mark.width.baseVal.value / 2
      const y = kind === 'area' ? mark.cy.baseVal.value : mark.y.baseVal.value + 6
      return {size:[canvas.width,canvas.height],pixel:[...ctx.getImageData(Math.round(x * 2),Math.round(y * 2),1,1).data]}
    },{data:png.toString('base64'),kind})
    expect(probe.size,kind).toEqual([1280,600])
    expect(probe.pixel,kind).toEqual([8,125,186,255])
  }
})

test('keyboard inspection draws the same emphasis as the pointer and the hairline eases',async ({page})=>{
  for (const kind of ['grouped-bar','area','heatmap']) {
    await mount(page,{config:config(kind)})
    await settle(page)
    const plot = page.locator('main svg').first()
    const markup = () => plot.evaluate(svg=>svg.innerHTML)
    const slider = page.getByRole('slider',{name:'Inspect Orders'})
    await plot.locator('rect[fill=transparent]').nth(1).hover()
    await plot.locator('rect[fill=transparent]').nth(4).hover()
    // The hairline is already in the plot, so it travels instead of jumping.
    expect((await motion(page)).transitions,kind).toContain('transform')
    await settle(page)
    const pointed = await markup()
    await expect(slider).toHaveAttribute('aria-valuetext','May · Tasting room 107 · Online 118')
    await slider.press('Escape')
    await expect(plot.locator('line[transform]')).toHaveCount(0)
    await slider.focus()
    for (let i = 0; i < 4; i++) await slider.press('ArrowRight')
    expect((await motion(page)).transitions,kind).toContain('transform')
    await settle(page)
    expect(await markup(),kind).toBe(pointed)
    await expect(slider).toHaveAttribute('aria-valuetext','May · Tasting room 107 · Online 118')
    if (kind === 'grouped-bar') {
      const bars = plot.locator('.fj-chart-grow').first().locator('rect')
      await expect(bars.nth(4)).toHaveCSS('opacity','1')
      await expect(bars.nth(0)).toHaveCSS('opacity','0.65')
    }
    if (kind === 'area') {
      await expect(plot.locator('circle[transform]')).toHaveCount(2)
      await expect(plot.locator('.fj-chart-seq circle').first()).toHaveCSS('opacity','0.5')
    }
  }
})

test('legend changes and new data ease shared geometry instead of redrawing the plot',async ({page})=>{
  await mount(page,{config:config('grouped-bar')})
  await settle(page)
  const first = page.locator('svg .fj-chart-grow').first().locator('rect').first()
  await first.evaluate(el=>{ el.kept = true })
  const width = await first.evaluate(el=>el.getBoundingClientRect().width)
  await page.getByRole('button',{name:'Online'}).click()
  const eased = await motion(page)
  expect(eased.entry).toEqual([])
  expect(eased.transitions).toEqual(expect.arrayContaining(['width','x']))
  await settle(page)
  expect(await first.evaluate(el=>el.kept)).toBe(true)
  expect(await first.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(width * 1.5)
  // A returning series enters on its own while the other one makes room.
  await page.getByRole('button',{name:'Online'}).click()
  expect((await motion(page)).entry).toEqual(['fj-chart-grow'])
  await settle(page)
  await page.evaluate(config=>window.setChart({config}),config('grouped-bar',{series:pair.map(s=>({...s,values:s.values.map(v=>v * 2 % 150)}))}))
  const updated = await motion(page)
  expect(updated.entry).toEqual([])
  expect(updated.transitions).toEqual(expect.arrayContaining(['height','y']))
  expect(await first.evaluate(el=>el.kept)).toBe(true)
})

test('the glow finish stays off text and is absent for forced colors and the contrast preset',async ({page})=>{
  const finish = () => page.locator('main svg').first().evaluate(svg=>({
    filtered:[...svg.querySelectorAll('*')].filter(el=>getComputedStyle(el).filter !== 'none').map(el=>el.tagName),
    bar:[...svg.querySelectorAll('.fj-chart-grow rect')].map(el=>getComputedStyle(el).fill)[0],
  }))
  await mount(page,{config:config('combo'),finish:'glow'})
  await page.getByRole('slider',{name:'Inspect Orders'}).press('End')
  const lit = await finish()
  expect(lit.filtered.sort()).toEqual(['circle','path','rect'])
  expect(lit.bar).toMatch(/^url\(/)
  await expect(page.locator('figure')).toHaveAttribute('data-fjord-finish','glow')
  await page.locator('main').evaluate(el=>{ el.dataset.fjordPreset = 'contrast' })
  expect(await finish()).toEqual({filtered:[],bar:'rgb(8, 125, 186)'})
  const flat = (await download(page,'SVG')).toString()
  expect(flat).not.toMatch(/filter: url|fill: url/)
  await mount(page,{config:config('stacked-area'),finish:'glow'},{forcedColors:true})
  expect((await finish()).filtered).toEqual([])
  await expect(page.locator('svg path.fj-chart-fill').first()).toHaveCSS('fill','rgb(8, 125, 186)')
  await mount(page,{config:config('combo')})
  await page.getByRole('slider',{name:'Inspect Orders'}).press('End')
  expect(await finish()).toEqual({filtered:[],bar:'rgb(8, 125, 186)'})
  await expect(page.locator('figure')).not.toHaveAttribute('data-fjord-finish')
})

test('narrowing the range past the inspected label clears the inspection everywhere',async ({page})=>{
  await mount(page,{config:config('area'),brush:true})
  const inspect = page.getByRole('slider',{name:'Inspect Orders'})
  const readout = page.locator('.fj-chart-readout')
  await inspect.focus()
  await inspect.press('Home')
  await expect(readout).toHaveText('Jan · Tasting room 58 · Online 82')
  await expect(page.locator('svg line[stroke-dasharray="4 4"]')).toHaveCount(1)
  const start = page.getByRole('slider',{name:'Start of range shown in Orders'})
  await start.press('ArrowRight')
  await start.press('ArrowRight')
  await expect(readout).toHaveText('Select a point or use the slider.')
  await expect(page.locator('svg line[stroke-dasharray="4 4"]')).toHaveCount(0)
  // The slider rests on the first label in range and announces that label.
  expect(await inspect.evaluate(el=>[el.min,el.max,el.value,el.getAttribute('aria-valuetext')]))
    .toEqual(['2','5','2','Mar · Tasting room 65 · Online 103'])
  await inspect.press('End')
  await expect(readout).toHaveText('Jun · Tasting room 139 · Online 96')
  const end = page.getByRole('slider',{name:'End of range shown in Orders'})
  await end.press('ArrowLeft')
  await expect(readout).toHaveText('Select a point or use the slider.')
  expect(await inspect.evaluate(el=>[el.value,el.getAttribute('aria-valuetext')])).toEqual(['2','Mar · Tasting room 65 · Online 103'])
  // A label still in range stays inspected while the range moves.
  await inspect.press('End')
  await start.press('ArrowLeft')
  await expect(readout).toHaveText('May · Tasting room 107 · Online 118')
  expect(await inspect.evaluate(el=>el.value)).toBe('4')
})

test('the range brush works from the keyboard and reports the labels at both ends',async ({page})=>{
  await mount(page,{config:config('area'),brush:true})
  const group = page.getByRole('group',{name:'Range shown in Orders'})
  const start = group.getByRole('slider',{name:'Start of range shown in Orders'})
  const end = group.getByRole('slider',{name:'End of range shown in Orders'})
  await expect(start).toHaveAttribute('aria-valuetext','Jan')
  await expect(end).toHaveAttribute('aria-valuetext','Jun')
  await start.focus()
  await start.press('ArrowRight')
  await start.press('ArrowRight')
  await expect(start).toHaveAttribute('aria-valuetext','Mar')
  await expect(group).toContainText('From')
  await expect(group).toContainText('Mar')
  await page.keyboard.press('Tab')
  await expect(end).toBeFocused()
  await end.press('ArrowLeft')
  await expect(end).toHaveAttribute('aria-valuetext','May')
  await expect(page.locator('svg .fj-chart-seq').first().locator('circle')).toHaveCount(3)
  // The ends stop one label apart.
  await end.press('Home')
  await expect(end).toHaveAttribute('aria-valuetext','Apr')
  await start.press('End')
  await expect(start).toHaveAttribute('aria-valuetext','Mar')
  const inspect = page.getByRole('slider',{name:'Inspect Orders'})
  await inspect.press('End')
  await expect(inspect).toHaveAttribute('aria-valuetext','Apr · Tasting room 112 · Online 86')
  await inspect.press('Home')
  await expect(inspect).toHaveAttribute('aria-valuetext','Mar · Tasting room 65 · Online 103')
  await page.locator('summary').click()
  await expect(page.locator('tbody tr')).toHaveCount(6)
  expect(await page.locator('figure').evaluate(el=>el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await page.setViewportSize({width:320,height:800})
  expect(await page.locator('figure').evaluate(el=>el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
})

test('a dense sparkline keeps its line bitmap while inspection and the legend state change',async ({page})=>{
  await page.addInitScript(()=>{
    window.segments = 0
    const lineTo = CanvasRenderingContext2D.prototype.lineTo
    CanvasRenderingContext2D.prototype.lineTo = function (...args) { window.segments++; return lineTo.apply(this,args) }
  })
  const labels = Array.from({length:6000},(_,i)=>'T'+i)
  await mount(page,{config:{kind:'sparkline',title:'Orders',labels,series:[{name:'Load',values:labels.map((_,i)=>Math.sin(i / 90) * 40 + i / 100)}]},finish:'glow',brush:true})
  await expect(page.locator('main canvas')).toBeVisible()
  expect(await page.locator('main svg').first().evaluate(svg=>svg.childElementCount)).toBe(0)
  const drawn = await page.evaluate(()=>window.segments)
  expect(drawn).toBeGreaterThanOrEqual(5999)
  const slider = page.getByRole('slider',{name:'Inspect Orders'})
  await slider.focus()
  for (let i = 0; i < 20; i++) await slider.press('ArrowRight')
  await page.locator('main canvas').hover({position:{x:200,y:60}})
  // Each repaint adds the hairline only. The series is never stroked again.
  expect(await page.evaluate(()=>window.segments) - drawn).toBeLessThanOrEqual(40)
  expect(await page.locator('main canvas').evaluate(el=>el.getAnimations().every(a=>a.effect.getComputedTiming().endTime <= 280))).toBe(true)
})

test('the older bar, line and donut charts enter from their final markup',async ({page})=>{
  await mount(page,{older:true},{attrs:slow})
  const names = selector => page.locator(selector).first().evaluate(el=>el.getAnimations().map(a=>a.animationName))
  expect(await names('.fj-chart-plot > svg > rect')).toEqual(['fj-plot-rise'])
  expect(await names('.fj-chart-plot svg svg polyline')).toEqual(['fj-plot-wipe'])
  expect(await names('.fj-chart-plot > svg > circle')).toEqual(['fj-plot-show'])
  expect(await names('.fj-donut-wheel circle')).toEqual(['fj-plot-sweep'])
  // The positive bar hangs from the zero line and the negative bar stands on it.
  const zero = await page.locator('.fj-chart-plot > svg > line').nth(1).evaluate(el=>el.getBoundingClientRect().y)
  const bars = page.locator('.fj-chart-plot > svg > rect')
  expect(Math.abs(await bars.nth(0).evaluate(el=>el.getBoundingClientRect().bottom) - zero)).toBeLessThan(1.5)
  expect(Math.abs(await bars.nth(1).evaluate(el=>el.getBoundingClientRect().top) - zero)).toBeLessThan(1.5)
  await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()))
  await expect(bars.first()).toHaveCSS('transform','none')
  await expect(page.locator('.fj-chart-plot svg svg polyline')).toHaveCSS('clip-path','none')
  await page.getByRole('button',{name:'SMS: -28'}).first().focus()
  expect(await bars.first().evaluate(el=>el.getAnimations().map(a=>a.transitionProperty))).toEqual(['opacity'])
})

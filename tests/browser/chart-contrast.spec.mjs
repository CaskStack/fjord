import {test,expect} from '@playwright/test'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const scores = ['Fruit','Acidity','Tannin','Body','Finish','Aroma']
const vintages = ['2019','2020','2021','2022','2023','2024'].map((name,i) => ({name,values:scores.map((_,j) => 3 + (i + j * 2) % 6)}))
const periods = [
  {id:'week',label:'7 days',stats:[{label:'Orders',value:'174',change:'+6%'}],
    config:{kind:'grouped-bar',title:'Week',labels:['Mon','Tue','Wed'],series:vintages.slice(0,6).map(s => ({...s,values:s.values.slice(0,3)}))}},
  {id:'month',label:'30 days',config:{kind:'area',title:'Month',labels:['W1','W2','W3'],series:[{name:'Orders',values:[4,3,5]}]}},
]

async function mount(page,mode,material,forced = false) {
  const {outputFiles} = await build({bundle:true,write:false,jsx:'automatic',minify:true,stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client'
    import {Chart,PeriodSwitcher} from './packages/charts/src/index.tsx'
    createRoot(document.querySelector('main')).render(<>
      <Chart material="${material}" finish="glow" config={${JSON.stringify({kind:'radar',title:'Scores',labels:scores,series:vintages})}}/>
      <PeriodSwitcher label="Period" material="${material}" periods={${JSON.stringify(periods)}}/>
    </>)`}})
  await page.setViewportSize({width:900,height:1400})
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:forced ? 'active' : 'none'})
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><html lang="en" data-fjord-mode="${mode}"><title>Chart contrast</title><link rel="stylesheet" href="/packages/css/style.css"><body style="margin:0;background:Canvas"><main style="padding:1rem"></main></body>`)
  await page.addScriptTag({content:outputFiles[0].text})
  await page.locator('figure[data-fjord-chart=radar]').waitFor()
}

// Resolve any CSS colour through a canvas, then compare with WCAG relative luminance.
const measure = () => {
  const ctx = document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const rgb = color => { ctx.clearRect(0,0,1,1); ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0,0,1,1); return [...ctx.getImageData(0,0,1,1).data] }
  const backdrop = el => {
    const layers = []
    for (let n = el; n; n = n.parentElement) {
      const c = rgb(getComputedStyle(n).backgroundColor)
      if (c[3]) layers.push(c)
      if (c[3] === 255) break
    }
    // Composite from the back so translucent tints count as they are seen.
    return layers.reverse().reduce((under,[r,g,b,a]) => { const t = a / 255; return [r*t + under[0]*(1-t), g*t + under[1]*(1-t), b*t + under[2]*(1-t)] }, [255,255,255])
  }
  const lum = c => { const [r,g,b] = c.slice(0,3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126*r + .7152*g + .0722*b }
  const ratio = (a,b) => { const [x,y] = [lum(a),lum(b)].sort((p,q) => q - p); return (x + .05) / (y + .05) }
  const figure = document.querySelector('figure[data-fjord-chart=radar]')
  const bg = backdrop(figure)
  const outlines = [...figure.querySelectorAll('svg path[stroke-linejoin=round]')].map(p => ratio(rgb(getComputedStyle(p).stroke),bg))
  const text = [...figure.querySelectorAll('svg text')].map(t => ratio(rgb(getComputedStyle(t).fill),bg) * Number(getComputedStyle(t).opacity))
  const bars = document.querySelector('[data-fjord-periods] figure')
  const barBg = backdrop(bars)
  const rects = [...bars.querySelectorAll('svg .fj-chart-grow rect')].map(r => ratio(rgb(getComputedStyle(r).fill),barBg))
  return {outlines,text,rects}
}

for (const mode of ['light','dark']) for (const material of ['solid','glass']) {
  test(`radar and period switcher meet WCAG 2.2 AA contrast in ${mode} mode on ${material}`, async ({page}) => {
    await mount(page,mode,material)
    const seen = await page.evaluate(measure)
    expect(seen.outlines).toHaveLength(6)
    expect(seen.rects.length).toBeGreaterThanOrEqual(18)
    // 1.4.11 asks 3:1 for each series outline and bar against the card. Dark
    // mode keeps 4.5:1 so translucent glass over a bright backdrop stays above it.
    for (const r of [...seen.outlines,...seen.rects]) expect(r,JSON.stringify(seen)).toBeGreaterThanOrEqual(mode === 'dark' ? 4.5 : 3)
    // 1.4.3: axis and scale labels.
    for (const r of seen.text) expect(r,JSON.stringify(seen.text)).toBeGreaterThanOrEqual(4.5)
    await page.addScriptTag({path:axe})
    const violations = await page.evaluate(async () => (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}))
      .violations.map(v => v.id + ': ' + v.nodes.map(n => n.target).join(' ')))
    expect(violations).toEqual([])
  })
}

test('forced colours on a dark theme keep the series at 3:1 against the forced background', async ({page}) => {
  await mount(page,'dark','glass',true)
  const seen = await page.evaluate(measure)
  for (const r of [...seen.outlines,...seen.rects]) expect(r,JSON.stringify(seen)).toBeGreaterThanOrEqual(3)
})

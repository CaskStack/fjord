import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Chart } from '@caskstack/fjord-charts'

const labels = ['Jan','Feb','Mar','Apr']
const render = (kind, series, extra = {}) => renderToStaticMarkup(createElement(Chart, {...extra,
  config:{kind, title:'Report', labels, series, ...extra.config}})).replace(/<style>[^]*?<\/style>/,'')
const two = [{name:'A',values:[1,2,3,4]},{name:'B',values:[2,1,-1,3]}]

test('patterns are opt in per series or for the whole chart', () => {
  assert.doesNotMatch(render('grouped-bar', two), /<pattern|fj-chart-key/)
  const auto = render('grouped-bar', two, {config:{patterns:true}})
  // Series cycle through solid, hatch and dots. Solid needs no tile.
  assert.equal(auto.match(/<pattern /g).length, 2, 'one tile in the plot and one in the legend')
  assert.match(auto, /<rect [^>]*class="fj-chart-p" fill="url\(#[^)]+-pattern-1\)"/)
  assert.doesNotMatch(auto, /-pattern-0/)
  assert.match(auto, /<pattern id="[^"]+-pattern-1" class="fj-chart-pat" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate\(45\)">/)
  assert.match(auto, /<svg class="fj-chart-key" viewBox="0 0 12 12" aria-hidden="true">/)
  const dots = render('stacked-area', [{...two[0], pattern:'dots'}, {...two[1], pattern:'none'}])
  assert.match(dots, /<path class="fj-chart-fill fj-chart-p" d="M[^"]+" fill="url\(#[^)]+-pattern-0\)"/)
  assert.match(dots, /<circle class="fj-chart-ink" cx="4" cy="4" r="2"/)
  // An unknown name is ignored like an invalid colour.
  assert.match(dots, /<path class="fj-chart-fill fj-chart-g" d="M[^"]+" fill="url\(#[^)]+-area-1\)"/)
  assert.match(render('funnel', [{name:'Stage', values:[4,3,2,1], pattern:'hatch'}]), /<rect [^>]*fill="url\(#[^)]+-pattern-0\)" class="fj-chart-p"/)
  // Kinds and series without a filled shape keep a plain swatch and no tile.
  for (const kind of ['sparkline','heatmap','scatter']) assert.doesNotMatch(render(kind, two, {config:{patterns:true}}), /<pattern|fj-chart-key/, kind)
  const combo = render('combo', [two[0], {...two[1], pattern:'hatch'}, {name:'C', values:[1,1,1,1], pattern:'dots'}], {config:{patterns:true}})
  assert.equal(combo.match(/<pattern /g).length, 2, 'the hatched bars and their swatch, not the line')
  assert.doesNotMatch(combo, /-pattern-2/)
  // A pattern takes the place of the glow gradient on bars.
  const glow = render('grouped-bar', [{...two[0], pattern:'hatch'}, two[1]], {finish:'glow'})
  assert.match(glow, /fill="url\(#[^)]+-pattern-0\)"/)
  assert.doesNotMatch(glow, /-bar-0/)
  assert.match(glow, /-bar-1/)
})

test('forced colors draw pattern tiles in system colours', () => {
  const html = renderToStaticMarkup(createElement(Chart, {config:{kind:'grouped-bar', title:'Report', labels, series:two, patterns:true}}))
  const rules = html.match(/<style>([^]*?)<\/style>/)[1]
  assert.match(rules, /@media\(forced-colors:active\)\{\[data-fjord-chart\] \.fj-chart-pat>rect:first-child\{fill:Canvas;fill-opacity:1\}\[data-fjord-chart\] \.fj-chart-pat>\.fj-chart-ink\{fill:CanvasText\}\}/)
  // The exit fade and the returning fade stay behind the motion gate.
  const [before, gated] = rules.split('@media(prefers-reduced-motion:no-preference){@scope')
  assert.doesNotMatch(before, /@starting-style/)
  assert.match(gated, /@starting-style\{\[data-fjord-chart\] \.fj-chart-ghost\{opacity:1\}\[data-fjord-chart\] g\[data-fj-return\]\{opacity:0\}\}/)
})

test('a brushed bar or combo chart draws every label behind a clip of the plot', () => {
  for (const kind of ['grouped-bar','stacked-bar','combo','area']) {
    const html = render(kind, two, {brush:true})
    assert.match(html, /<clipPath id="[^"]+-clip"><rect x="[\d.]+" width="[\d.]+" y="6" height="264"><\/rect><\/clipPath><g clip-path="url\(#[^)]+-clip\)">/, kind)
    assert.match(html, /aria-label="Start of range shown in Report"/, kind)
    assert.doesNotMatch(html, /NaN|Infinity/, kind)
  }
  // Without a brush the markup has no clip.
  assert.doesNotMatch(render('grouped-bar', two), /clipPath/)
})

test('the brush keeps every point and maps the span onto the plot', async () => {
  const {JSDOM} = await import('jsdom')
  const {act} = await import('react')
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
  const move = (name,value) => act(()=>{
    const input = document.querySelector('[aria-label^="'+name+'"]')
    setValue.call(input,String(value))
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  const points = () => document.querySelector('svg path.fj-chart-draw').getAttribute('d').split('L').length
  try {
    await act(()=>root.render(createElement(Chart,{brush:true,config:{kind:'combo',title:'Orders',labels,series:two}})))
    const bars = [...document.querySelectorAll('svg .fj-chart-grow rect')]
    assert.equal(points(), 4)
    await move('Start',2)
    // The same nodes and the same number of points carry the new span.
    assert.equal(points(), 4)
    assert.deepEqual([...document.querySelectorAll('svg .fj-chart-grow rect')], bars)
    assert.ok(Number(bars[0].getAttribute('x')) < 88)
    assert.equal(document.querySelectorAll('svg rect[fill=transparent]').length, 2)
    await act(()=>document.querySelector('svg rect[fill=transparent]').dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
    assert.equal(document.querySelector('.fj-chart-readout').textContent,'Mar · A 3 · B -1')
    // jsdom has no matchMedia, so a legend change leaves no fading copy behind.
    await act(()=>root.render(createElement(Chart,{config:{kind:'grouped-bar',title:'Orders',labels,series:two}})))
    await act(()=>document.querySelector('button[aria-pressed]').click())
    assert.equal(document.querySelector('button[aria-pressed]').getAttribute('aria-pressed'), 'false')
    assert.equal(document.querySelectorAll('.fj-chart-ghost').length, 0)
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
})

test('liquid curves pass through the exact sample coordinates and stay within each segment',()=>{
  const values=[2,9,7,1,1,-3,5]
  const svg=render('area',[{name:'Visits',values}],{liquid:true,config:{labels:values.map(String)}})
  const path=svg.match(/class="fj-chart-draw"[^>]* d="M([^"]+)"/)[1]
  const marks=[...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>m.slice(1).map(Number))
  assert.equal(marks.length,values.length)
  const [start,...segments]=path.split('C')
  assert.deepEqual(start.split(',').map(Number),marks[0])
  assert.equal(segments.length,values.length-1)
  segments.forEach((segment,i)=>{
    const [a,b,c,d,x,y]=segment.split(/[ ,]/).map(Number)
    assert.deepEqual([x,y],marks[i+1])
    assert.ok(marks[i][0]<a&&a<c&&c<x)
    for(const control of [b,d]) assert.ok(control>=Math.min(marks[i][1],y)&&control<=Math.max(marks[i][1],y))
  })
})

test('glass rims keep the measured heights of positive, zero and negative bars',()=>{
  const data=[{name:'Change',values:[10,0,-5,8]}]
  const bars=extra=>render('grouped-bar',data,extra).match(/<rect [^>]* y="[^"]+" height="[^"]+"[^>]*>/g)
  const geometry=rect=>rect.match(/ (?:x|y|width|height)="[^"]+"/g)
  const glass=bars({liquid:true})
  assert.equal(glass.length,4)
  assert.deepEqual(glass.map(geometry),bars({}).map(geometry))
  assert.ok(glass.every(rect=>rect.includes('-rim)')))
  assert.doesNotMatch(render('grouped-bar',[{...data[0],pattern:'dots'}],{liquid:true}),/-rim/)
})

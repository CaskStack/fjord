import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Chart, PeriodSwitcher } from '@caskstack/fjord-charts'

function render(kind, rows, labels = rows[0].map((_,i) => 'Group ' + i)) {
  const series = rows.map((values,i) => ({values, name:'Series ' + i}))
  return renderToStaticMarkup(createElement(Chart, {config:{kind, labels, series, title:'Report'}}))
}

test('charts render finite SVG geometry on the server with mixed signs, zeroes and large magnitudes', () => {
  const input = [-1e308, 0, 1e308]
  for (const kind of ['area','stacked-area','sparkline','stacked-bar','grouped-bar','heatmap','combo',
    'scatter','bubble','waterfall','gauge','funnel','treemap','sankey','radar']) {
    const rows = ['treemap','funnel','sankey'].includes(kind) ? [[0,2,3]] :
      kind === 'radar' ? [[0,1e308,3],[1e-300,0,1e308]] :
      kind === 'bubble' ? [input,input,[0,1,2]] :
      kind === 'gauge' ? [[100]] : kind === 'waterfall' ? [input] : [input,input]
    const result = render(kind,rows,kind === 'sankey' ? ['A → B','C → B','C → D'] : undefined)
    assert.match(result, /<svg[^>]+viewBox="0 0 640 300"/,kind)
    assert.match(result, /<(path|circle|rect|polyline) /,kind)
    assert.doesNotMatch(result, /NaN|Infinity/,kind)
    assert.match(result, /View data/)
  }
})

const css = html => html.match(/<style>([^]*?)<\/style>/)[1]
const sample = (kind, extra) => full(kind, extra).replace(/<style>[^]*?<\/style>/,'')
const full = (kind, extra) => renderToStaticMarkup(createElement(Chart, {...extra, config:{kind, title:'Report',
  labels:['Jan','Feb','Mar','Apr'], series:[{name:'A',values:[1,2,3,4]},{name:'B',values:[2,1,-1,3]}]}}))

test('server markup holds the final geometry and leaves motion to gated CSS', () => {
  const area = sample('area'), bars = sample('grouped-bar')
  // The drawn line is a full path. Only an animation supplies a dash offset.
  assert.match(area, /<path class="fj-chart-draw" pathLength="1" d="M[\d.,L]+" fill="none"/)
  assert.match(area, /<path class="fj-chart-fill fj-chart-g" d="M[\d.,L]+Z"/)
  assert.match(bars, /<g fill="#087dba" class="fj-chart-grow" style="--fj-chart-base:[\d.]+px">/)
  for (const html of [area, bars]) assert.doesNotMatch(html, /stroke-dashoffset|scale\(|opacity="0"|opacity:0/)
  {
    const [before, gated] = css(full('area')).split('@media(prefers-reduced-motion:no-preference){@scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]){')
    assert.ok(gated, 'expected the shared reduced motion gate')
    assert.doesNotMatch(before, /\b(transition|animation)\s*:/)
    assert.match(gated, /var\(--fj-motion-time,\.2s\) var\(--fj-motion-ease,cubic-bezier\(\.23,1,\.32,1\)\)/)
    // Each entry lasts four fifths of a beat and the stagger stops at 64ms, so it ends within 300ms.
    assert.deepEqual([...gated.matchAll(/animation-delay:(\d+)ms/g)].map(m => +m[1]), [8,16,24,32,40,48,56,64])
  }
})

test('the glow finish is opt in and adds gradients and a halo without touching text', () => {
  const plain = sample('grouped-bar')
  assert.doesNotMatch(plain, /data-fjord-finish|<filter|filter=|-bar-/)
  assert.doesNotMatch(sample('area', {finish:'flat'}), /data-fjord-finish|<filter|filter=/)
  const bars = sample('grouped-bar', {finish:'glow'})
  assert.match(bars, /<figure[^>]+data-fjord-finish="glow"/)
  assert.match(bars, /<filter id="([^"]+)-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="640" height="300">/)
  assert.match(bars, /<rect [^>]*class="fj-chart-g" fill="url\(#[^)]+-bar-0\)"/)
  assert.match(sample('area', {finish:'glow'}), /<path class="fj-chart-draw"[^>]+filter="url\(#[^)]+-glow\)"/)
  for (const kind of ['area','grouped-bar','heatmap','combo'])
    assert.doesNotMatch(sample(kind, {finish:'glow'}), /<text[^>]+filter=/, kind)
  // Forced colors, a contrast preference and the contrast preset all drop the finish.
  const rules = css(full('grouped-bar', {finish:'glow'}))
  assert.match(rules, /@media\(forced-colors:active\),\(prefers-contrast:more\)\{\[data-fjord-chart\] svg \*\{filter:none\}/)
  assert.match(rules, /\[data-fjord-preset=contrast\] \[data-fjord-chart\] svg \*\{filter:none\}/)
  assert.match(rules, /\[data-fjord-preset=contrast\] \[data-fjord-finish\] \.fj-chart-g\{fill:inherit\}/)
})

test('the range brush is offered for time series, bars and combos, with two named sliders', () => {
  const area = sample('area', {brush:true})
  assert.match(area, /role="group" aria-label="Range shown in Report"/)
  assert.match(area, /<input type="range" min="0" max="3" aria-valuetext="Jan" aria-label="Start of range shown in Report" value="0"\/>/)
  assert.match(area, /aria-valuetext="Apr" aria-label="End of range shown in Report" value="3"\/>/)
  for (const kind of ['stacked-area','sparkline','grouped-bar','stacked-bar','combo']) assert.match(sample(kind, {brush:true}), /Range shown in/, kind)
  for (const kind of ['heatmap']) assert.doesNotMatch(sample(kind, {brush:true}), /Range shown in/, kind)
  assert.doesNotMatch(sample('area'), /Range shown in/)
})

test('invalid dimensions and weights produce a message instead of a misleading chart', () => {
  for (const [kind,rows] of [['area',[[]]],['heatmap',[[1],[2,3]]],['area',[[Infinity]]],
    ['combo',[[1]]],['gauge',[[101]]],['bubble',[[1],[2],[-1]]],['scatter',[[1]]],
    ['treemap',[[0,0]]],['sankey',[[4]]],['funnel',[[-3,2]]],
    ['radar',[[1,2]]],['radar',[[0,0,0],[0,0,0]]],['radar',[[1,2,3],[1,-2,3]]]]) {
    const html = render(kind,rows)
    assert.match(html, /<p>.+<\/p>/,kind)
    assert.doesNotMatch(html, /<svg/,kind)
  }
})

test('dense sparklines use a canvas and retain keyboard inspection without rendering thousands of hidden marks', () => {
  const html = render('sparkline',[Array.from({length:10000},(_,i)=>i)])
  assert.match(html, /<canvas/)
  assert.match(html, /max="9999"/)
  assert.doesNotMatch(html, /<rect|<tr>/)
})

test('bad chart kinds and malformed data do not fall through to a different renderer', () => {
  for (const [kind,rows,labels] of [['area',[[4]],[' ']],['unsupported',[[1]]],['sankey',[[1]],[42]],
    [null,[[1]]],['area',[[1]],null],['area',[null],['A']]]) {
    const html = render(kind,rows,labels)
    assert.match(html, /<p>.+<\/p>/)
    assert.doesNotMatch(html, /<svg/)
  }
})

test('inspection tracks labels across reorder, filtering and unmounts, and legend state recovers', async () => {
  const {JSDOM} = await import('jsdom')
  const {act} = await import('react')
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const months = ['Jan','Feb','Mar']
  const make = (title,labels,names) => createElement(Chart,{key:title,syncGroup:'sales',
    config:{kind:'area',title,labels,series:names.map(name=>({name,values:labels.map(label=>months.indexOf(label)+1)}))}})
  const update = (labels,names=['A','B'])=>act(()=>root.render([
    labels && make('Orders',labels,names),make('Revenue',months,['Total'])]))
  const find = selector => document.querySelector(selector)
  const inspect = () => act(()=>find('[aria-label="Inspect Orders"]').focus())
  const linked = () => find('figure:last-child .fj-chart-readout').textContent
  try {
    await update(['Mar','Jan'])
    await inspect()
    assert.equal(linked(),'Mar · Total 3')
    await update(['Jan','Mar'])
    assert.equal(find('[aria-label="Inspect Orders"]').value,'1')
    assert.equal(linked(),'Mar · Total 3')
    await update(['Jan','Feb'])
    assert.match(linked(),/Select a point/)
    await act(()=>find('[aria-pressed]').click())
    await update(months,['A'])
    await update(months,['A','B'])
    assert.equal(find('[aria-pressed]').getAttribute('aria-pressed'),'true')
    await act(()=>find('[aria-label="Inspect Orders"]').blur())
    await inspect()
    assert.equal(linked(),'Jan · Total 1')
    await update(null)
    assert.match(linked(),/Select a point/)
    // Series keep their nodes across legend changes, so shared geometry can ease.
    await update(months,['A','B'])
    const kept = find('figure svg path.fj-chart-draw')
    await act(()=>find('[aria-pressed]').nextSibling.click())
    assert.equal(find('figure svg path.fj-chart-draw'),kept)
    assert.equal(document.querySelectorAll('figure:first-child path.fj-chart-draw').length,1)
    // Pointer and keyboard inspection draw the same plot.
    const plotOf = () => find('figure svg').innerHTML
    await act(()=>find('[aria-label="Inspect Orders"]').blur())
    await act(()=>find('figure svg rect[fill=transparent]:last-child').dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
    const pointed = plotOf()
    assert.match(pointed,/<line transform="translate\([\d.]+\)"/)
    assert.match(pointed,/<circle r="6" transform="translate\([\d.]+ [\d.]+\)"/)
    await act(()=>find('figure').firstChild.nextSibling.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})))
    assert.doesNotMatch(plotOf(),/<line transform/)
    const slider = find('[aria-label="Inspect Orders"]')
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
    await act(()=>{ setValue.call(slider,'2'); slider.dispatchEvent(new window.Event('input',{bubbles:true})) })
    assert.equal(plotOf(),pointed)
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
})

test('the brush narrows the plot and the inspection range while the table keeps every row', async () => {
  const {JSDOM} = await import('jsdom')
  const {act} = await import('react')
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const labels = ['Jan','Feb','Mar','Apr','May']
  const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
  const move = (name,value) => act(()=>{
    const input = document.querySelector('[aria-label^="'+name+'"]')
    setValue.call(input,String(value))
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  const get = name => document.querySelector('[aria-label^="'+name+'"]')
  const marks = () => document.querySelectorAll('svg .fj-chart-seq circle').length
  try {
    await act(()=>root.render(createElement(Chart,{brush:true,config:{kind:'area',title:'Orders',labels,
      series:[{name:'A',values:[1,2,3,4,5]}]}})))
    assert.equal(marks(),5)
    await move('Start',2)
    assert.equal(marks(),3)
    assert.equal(get('Start').getAttribute('aria-valuetext'),'Mar')
    assert.equal(get('Start').parentNode.textContent,'FromMar')
    assert.equal(get('Inspect').min,'2')
    assert.match(document.querySelector('svg').textContent,/^[\d.]+MarAprMay$/)
    // The ends cannot cross: each keeps at least two labels in view.
    await move('End',0)
    assert.equal(get('End').value,'3')
    await move('Start',4)
    assert.equal(get('Start').value,'2')
    assert.equal(marks(),2)
    // Inspection reports the label under the narrowed plot.
    await act(()=>document.querySelector('svg rect[fill=transparent]').dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
    assert.equal(document.querySelector('.fj-chart-readout').textContent,'Mar · A 3')
    await act(()=>{ document.querySelector('details').open = true; document.querySelector('details').dispatchEvent(new window.Event('toggle')) })
    assert.equal(document.querySelectorAll('tbody tr').length,5)
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
})

test('radar draws one closed outline per series with a point on every spoke', () => {
  const labels = ['Fruit','Acidity','Tannin','Body','Finish']
  const html = renderToStaticMarkup(createElement(Chart, {config:{kind:'radar', title:'Scores', labels,
    series:[{name:'2022',values:[8,7,5,6,8]},{name:'2023',values:[7,8,6,7,0]}]}}))
  assert.match(html, /data-fjord-chart="radar"/)
  const outlines = [...html.matchAll(/<path d="(M[^"]+Z)" fill="#[0-9a-f]+" fill-opacity/g)].map(m => m[1])
  assert.equal(outlines.length, 2)
  for (const d of outlines) assert.equal(d.match(/[ML]/g).length, labels.length)
  // A zero sits on the centre, not off the chart.
  assert.match(outlines[1], /L320\.00 150\.00Z$/)
  // Every axis is labelled and offers a pointer target, and the legend toggles series.
  for (const label of labels) assert.match(html, new RegExp('>' + label + '</text>'))
  assert.equal(html.match(/<path fill="transparent"/g).length, labels.length)
  assert.equal(html.match(/aria-pressed="true"/g).length, 2)
  assert.doesNotMatch(html.replace(/<style>[^]*?<\/style>/,''), /fj-chart-ghost|NaN|scale\(/)
})

test('a radar chart with many long labels thins them and keeps them short', () => {
  const labels = Array.from({length:30},(_,i) => 'A very long axis name ' + i)
  const html = renderToStaticMarkup(createElement(Chart, {config:{kind:'radar', title:'Many', labels,
    series:[{name:'Only',values:labels.map((_,i) => i + 1)}]}}))
  const shown = [...html.matchAll(/<text[^>]+text-anchor="(?:start|end|middle)"[^>]*>([^<]+)<\/text>/g)]
  assert.ok(shown.length <= 12, String(shown.length))
  assert.ok(shown.every(m => Array.from(m[1]).length <= 16))
})

const periods = [
  {id:'week',label:'7 days',stats:[{label:'Orders',value:'174',change:'+6%'}],
    config:{kind:'area',title:'Week',labels:['Mon','Tue','Wed'],series:[{name:'Orders',values:[1,2,3]}]}},
  {id:'month',label:'30 days',stats:[{label:'Orders',value:'742'}],
    config:{kind:'area',title:'Month',labels:['W1','W2','W3','W4'],series:[{name:'Orders',values:[4,3,5,6]}]}},
  {id:'mix',label:'Mix',config:{kind:'radar',title:'Mix',labels:['A','B','C'],series:[{name:'Orders',values:[1,2,3]}]}},
]

test('the period switcher renders native radios in a named group and the chosen period', () => {
  const html = renderToStaticMarkup(createElement(PeriodSwitcher, {label:'Period', periods, defaultValue:'month', finish:'glow'}))
  assert.match(html, /<fieldset class="fj-glass-choices"><legend>Period<\/legend><div role="presentation" class="fj-liquid fj-liquid-group fj-segments">/)
  assert.match(html, /value="week"\/><span>7 days<\/span>/)
  // Fallback styles sit in a sublayer of fjord, so the Fjord stylesheet always wins.
  assert.match(html, /<style>@layer fjord\{@layer periods\{/)
  assert.equal(html.match(/type="radio"/g).length, 3)
  assert.match(html, /<input type="radio" name="[^"]+" checked="" value="month"/)
  assert.match(html, /<figure[^>]+data-fjord-chart="area"[^>]+data-fjord-finish="glow"/)
  assert.match(html, /<figcaption>Month<\/figcaption>/)
  assert.match(html, /<dt>Orders<\/dt><dd>742<\/dd>/)
  // Nothing is announced on first render.
  assert.match(html, /<p class="fj-periods-status" role="status"><\/p>/)
  // An unknown value falls back to the first period and no periods renders a message.
  assert.match(renderToStaticMarkup(createElement(PeriodSwitcher, {label:'Period', periods, value:'gone'})), /<figcaption>Week<\/figcaption>/)
  assert.match(renderToStaticMarkup(createElement(PeriodSwitcher, {label:'Period', periods:[]})), /No periods available/)
  const style = html.match(/<style>([^]*?)<\/style>/)[1]
  const [before, gated] = style.split('@media(prefers-reduced-motion:no-preference){@scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]){')
  assert.ok(gated)
  assert.doesNotMatch(before, /\btransition\s*:/)
  assert.match(style, /forced-colors:active/)
})

test('the period switcher keeps the chart across periods of one kind and announces choices', async () => {
  const {JSDOM} = await import('jsdom')
  const {act} = await import('react')
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const changes = []
  const find = selector => document.querySelector(selector)
  try {
    await act(() => root.render(createElement(PeriodSwitcher, {label:'Period', periods, onChange:id => changes.push(id)})))
    assert.equal(find('[role=status]').textContent, '')
    const line = find('path.fj-chart-draw')
    await act(() => find('input[value=month]').click())
    assert.deepEqual(changes, ['month'])
    assert.equal(find('figcaption').textContent, 'Month')
    // Same kind, same nodes, so the outline eases to the new values.
    assert.equal(find('path.fj-chart-draw'), line)
    assert.equal(find('[role=status]').textContent, '30 days selected. Orders 742.')
    assert.equal(find('input[value=month]').checked, true)
    await act(() => find('input[value=mix]').click())
    assert.equal(find('figure').dataset.fjordChart, 'radar')
    assert.equal(find('[role=status]').textContent, 'Mix selected.')
    // A controlled switcher follows its value and still reports choices.
    await act(() => root.render(createElement(PeriodSwitcher, {label:'Period', periods, value:'week', onChange:id => changes.push(id), key:'controlled'})))
    await act(() => find('input[value=month]').click())
    assert.equal(changes.at(-1), 'month')
    assert.equal(find('figcaption').textContent, 'Week')
    // The parent kept 7 days, so nothing is announced.
    assert.equal(find('[role=status]').textContent, '')
    assert.equal(find('input[value=week]').checked, true)
    // When the parent accepts, the period it shows is announced.
    await act(() => root.render(createElement(PeriodSwitcher, {label:'Period', periods, value:'month', onChange:id => changes.push(id), key:'controlled'})))
    assert.equal(find('[role=status]').textContent, '30 days selected. Orders 742.')
    assert.equal(find('input[value=month]').checked, true)
  } finally {
    await act(() => root.unmount())
    Object.assign(global,saved)
    window.close()
  }
})

test('an all-zero radar series does not set the scale', () => {
  const html = renderToStaticMarkup(createElement(Chart, {config:{kind:'radar', title:'Rates', labels:['A','B','C'],
    series:[{name:'Empty',values:[0,0,0]},{name:'Rate',values:[.1,.2,.3]}]}}))
  assert.match(html, />0\.3<\/text>/)
  assert.doesNotMatch(html, />1<\/text>/)
})

test('supplied colours stay as given while defaults follow the colour scheme, except under forced colours', () => {
  const html = renderToStaticMarkup(createElement(Chart, {config:{kind:'radar', title:'Mix', labels:['A','B','C'],
    series:[{name:'Mine',values:[1,2,3],color:'#087dba'},{name:'Default',values:[3,2,1]}]}}))
  assert.match(html, /stroke="#087DBA"/)
  assert.match(html, /stroke="#cb571b"/)
  const style = html.match(/<style>([^]*?)<\/style>/)[1]
  assert.match(style, /@media\(forced-colors:none\)\{\n\[data-fjord-chart\] \[fill="#087dba"\]\{fill:light-dark\(#087dba,#4db3ea\)\}/)
})

test('duplicate period ids offer the first period once', () => {
  const html = renderToStaticMarkup(createElement(PeriodSwitcher, {label:'Period', periods:[periods[0], {...periods[1], id:'week'}]}))
  assert.equal(html.match(/type="radio"/g).length, 1)
})

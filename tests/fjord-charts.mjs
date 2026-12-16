import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Chart } from '@caskstack/fjord-charts'

function render(kind, rows, labels = rows[0].map((_,i) => 'Group ' + i)) {
  const series = rows.map((values,i) => ({values, name:'Series ' + i}))
  return renderToStaticMarkup(createElement(Chart, {config:{kind, labels, series, title:'Report'}}))
}

test('charts render finite SVG geometry on the server with mixed signs, zeroes and large magnitudes', () => {
  const input = [-1e308, 0, 1e308]
  for (const kind of ['area','stacked-area','sparkline','stacked-bar','grouped-bar','heatmap','combo',
    'scatter','bubble','waterfall','gauge','funnel','treemap','sankey']) {
    const rows = ['treemap','funnel','sankey'].includes(kind) ? [[0,2,3]] :
      kind === 'bubble' ? [input,input,[0,1,2]] :
      kind === 'gauge' ? [[100]] : kind === 'waterfall' ? [input] : [input,input]
    const result = render(kind,rows,kind === 'sankey' ? ['A → B','C → B','C → D'] : undefined)
    assert.match(result, /<svg[^>]+viewBox="0 0 640 300"/,kind)
    assert.match(result, /<(path|circle|rect|polyline) /,kind)
    assert.doesNotMatch(result, /NaN|Infinity/,kind)
    assert.match(result, /View data/)
  }
})

test('invalid dimensions and weights produce a message instead of a misleading chart', () => {
  for (const [kind,rows] of [['area',[[]]],['heatmap',[[1],[2,3]]],['area',[[Infinity]]],
    ['combo',[[1]]],['gauge',[[101]]],['bubble',[[1],[2],[-1]]],['scatter',[[1]]],
    ['treemap',[[0,0]]],['sankey',[[4]]],['funnel',[[-3,2]]]]) {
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
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
})

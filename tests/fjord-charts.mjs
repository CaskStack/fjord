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

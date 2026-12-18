import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h, act } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRoot } from 'react-dom/client'
import { LineChart, BarChart, MetricCard } from '../packages/react/dist/charts.js'

const data = [{label:'Mon',value:-3}, {label:'Tue',value:6}]
const render = node => JSDOM.fragment(renderToStaticMarkup(node))

test('bars share a zero baseline and have accessible formatted values', () => {
  const chart = render(h(BarChart, {title:'Growth',data,formatValue:n => n+'%'}))
  const [negative, positive] = chart.querySelectorAll('rect')
  assert.equal(negative.getAttribute('y'),'50%')
  assert.equal(negative.getAttribute('height'),'22.5%')
  assert.equal(positive.getAttribute('y'),'5%')
  assert.equal(positive.getAttribute('height'),'45%')
  assert.equal(chart.querySelector('details tbody td').textContent,'-3%')
  assert.equal(chart.querySelector('button').getAttribute('aria-label'),'Mon: -3%')
  const name = chart.querySelector('[role=img]').getAttribute('aria-labelledby')
  assert.match(chart.getElementById(name).textContent,/Growth/)
})

test('line charts cover one point, zero, mixed signs, invalid and empty input', () => {
  const line = data => render(h(LineChart,{title:'Visitors',data}))
  const single = line([{label:'Today',value:0}])
  assert.equal(single.querySelector('circle').getAttribute('cx'),'50%')
  assert.equal(single.querySelector('polyline'),null)
  assert.equal(line(data).querySelector('polyline').getAttribute('points'),'25,72.5 75,5')
  assert.match(line([]).textContent,/No data/)
  assert.match(line([{label:'Today',value:Infinity}]).textContent,/finite/)
})

test('metric cards show signed percentages and a comparison label', () => {
  const metric = render(h(MetricCard,{label:'Reach',value:'2,450',change:2.8,comparison:'vs May'}))
  assert.equal(metric.querySelector('dt').textContent,'Reach')
  assert.match(metric.querySelector('dd:last-child').textContent,/\+2.8% vs May/)
})

test('keyboard focus reveals a point without requiring a pointer', async () => {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('main'))
  try {
    await act(() => root.render(h(LineChart,{title:'Visitors',data})))
    await act(() => document.querySelector('button').focus())
    assert.equal(document.querySelector('.fj-chart-readout').textContent,'Mon -3')
    assert.equal(document.querySelector('circle').getAttribute('r'),'6')
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

test('bar charts name their zero line and chart entrances sit behind both reduced motion gates', async () => {
  const { readFile } = await import('node:fs/promises')
  const svg = kind => render(h(kind,{title:'Growth',data})).querySelector('[role=img]')
  // Mixed signs put zero in the middle. The markup itself carries no motion.
  assert.equal(svg(BarChart).getAttribute('style'),'--fj-chart-base:50%')
  assert.equal(svg(BarChart).querySelector('rect').getAttribute('style'),null)
  const css = (await readFile('packages/css/charts.css','utf8')).replace(/\/\*[^]*?\*\//g,'')
  const [before, after] = css.split('@media (prefers-reduced-motion: no-preference) {\n    @scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]) {')
  assert.ok(after,'expected the shared gate')
  assert.doesNotMatch(before,/\b(transition|animation)\s*:/)
  const [gated, rest] = after.split('\n    }\n  }\n')
  assert.doesNotMatch(rest,/\b(transition|animation)\s*:/)
  const timed = gated.match(/(transition|animation):[^;}]+/g)
  assert.equal(timed.length,2)
  for (const rule of timed) {
    assert.match(rule,/var\(--fj-motion-time\)/)
    assert.match(rule,/var\(--fj-motion-ease\)/)
  }
  // Every entrance starts from a keyframe and ends on the element's own values.
  for (const name of ['rise','wipe','show','sweep']) assert.match(before,new RegExp('@keyframes fj-plot-'+name+' \\{ from '))
})

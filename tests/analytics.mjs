import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { DonutChart, TrendChart } from '@caskstack/fjord-react'

const data = [{label:'Email',value:75},{label:'SMS',value:25}]
const labels = ['Jan','Feb']
const series = [{label:'Orders',values:[10,12]},{label:'Returns',values:[-4,-3]}]
const markup = (component,props) => renderToStaticMarkup(h(component,{label:'Results',...props}))

test('donut presents exact shares and handles zero, empty and invalid data', () => {
  const dom = JSDOM.fragment(markup(DonutChart,{data,formatValue:n => n+' visits'}))
  assert.equal(dom.querySelector('strong').textContent,'75%')
  assert.equal(dom.querySelector('button').textContent,'Email75 visits, 75%')
  assert.equal(dom.querySelectorAll('tbody tr').length,2)
  assert.match(markup(DonutChart,{data:[]}),/No data/)
  assert.match(markup(DonutChart,{data:[{label:'None',value:0}]}),/>0%</)
  for (const value of [-1,NaN,Infinity]) {
    assert.match(markup(DonutChart,{data:[{label:'Invalid',value}]}),/nonnegative/)
  }
})

test('trend preserves mixed signs, compares series and checks label counts', () => {
  const dom = JSDOM.fragment(markup(TrendChart,{labels,series}))
  assert.equal(dom.querySelectorAll('polyline').length,2)
  assert.equal(dom.querySelector('[aria-pressed=true]').textContent,'Feb')
  assert.equal(dom.querySelector('tbody tr:last-child td:last-child').textContent,'-3')
  assert.match(markup(TrendChart,{labels:[],series}),/No data/)
  assert.match(markup(TrendChart,{labels:['Jan'],series}),/finite value/)
  for (const values of [[0,0],[-Number.MAX_VALUE,Number.MAX_VALUE]]) {
    assert.doesNotMatch(markup(TrendChart,{labels,series:[{label:'Range',values}]}),/NaN|Infinity/)
  }
})

test('chart controls inspect values and respect a controlled selection', async () => {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('main'))
  try {
    const changes = []
    const onSelect = index => changes.push(index)
    const active = () => document.querySelector('[aria-pressed=true]').textContent
    await act(() => root.render(h(DonutChart,{label:'Channels',data,onSelect})))
    await act(() => document.querySelectorAll('button')[1].click())
    assert.match(active(),/SMS/)
    assert.match(document.querySelector('[role=status]').textContent,/25%/)
    await act(() => root.render(h(TrendChart,{label:'Results',labels,series,selected:1,onSelect})))
    await act(() => document.querySelector('button').click())
    assert.equal(active(),'Feb')
    assert.deepEqual(changes,[1,0])
    await act(() => root.render(h(TrendChart,{label:'Results',labels,series,selected:0,onSelect})))
    assert.equal(active(),'Jan')
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act,createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {DashboardBuilder} from '@caskstack/fjord-react'

const widgets = ['Sales','Forecast','Stock'].map(title => ({id:title,title,content:h('input',{defaultValue:title})}))
const props = {label:'Overview', widgets}
const order = root => [...root.querySelectorAll('[data-widget]:not([hidden])')].map(el => el.dataset.widget)
test('dashboard reconciles saved layouts with a changed widget catalog', () => {
  const layout = [{id:'Stock',wide:true},{id:'Stale'},{id:'Stock'},{id:'Sales',hidden:true}]
  const fragment = JSDOM.fragment(renderToStaticMarkup(h(DashboardBuilder,{...props,layout})))
  assert.deepEqual(order(fragment), ['Stock','Forecast'])
  assert.equal(fragment.querySelector('[data-widget=Stock]').dataset.wide,'true')
  assert.throws(() => renderToStaticMarkup(h(DashboardBuilder,{...props,widgets:widgets.concat(widgets)})), RangeError)
})

async function editor(run, layout) {
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window, document:global.document, IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const calls = []
  const get = selector => document.querySelector(selector)
  const click = name => act(() => get('[aria-label="'+name+'"]').click())
  try {
    await act(()=>root.render(h(DashboardBuilder,{...props,layout,onLayoutChange:next=>calls.push(next)})))
    await act(()=>get('[aria-expanded]').click())
    await run({get,click,calls,window})
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
}

test('dashboard editors resize, hide and reorder visible widgets without losing input state', () =>
  editor(async ({get,click,calls}) => {
    const input = get('[data-widget=Forecast] input')
    input.value = 'In progress'
    await click('Full width · Forecast')
    assert.equal(get('[data-widget=Forecast]').dataset.wide,'true')
    const toggle = get('fieldset label:nth-of-type(2) input')
    await act(()=>toggle.click())
    await click('Move Stock earlier')
    assert.deepEqual(order(document), ['Stock','Sales'])
    assert.equal(document.activeElement.getAttribute('aria-label'),'Move Stock later')
    assert.equal(get('[role=status]').textContent,'Stock moved to position 1 of 2.')
    await act(()=>toggle.click())
    assert.deepEqual(order(document), ['Stock','Forecast','Sales'])
    assert.equal(get('[data-widget=Forecast] input').value,'In progress')
    assert.deepEqual(calls.at(-1)[1],{id:'Forecast',hidden:false,wide:true})
    await act(()=>get('[aria-expanded]').click())
    assert.equal(get('.fj-dashboard-grip'),null)
  }))

test('controlled dashboard requests moves without mutating saved data or announcing uncommitted updates', () =>
  editor(async ({click,calls,get}) => {
    await click('Move Sales later')
    assert.deepEqual(calls[0].map(item=>item.id), ['Forecast','Sales','Stock'])
    assert.deepEqual(order(document), ['Sales','Forecast','Stock'])
    assert.equal(get('[role=status]').textContent,'')
  },Object.freeze([Object.freeze({id:'Sales'})])))

test('dashboard drop works with local handles only', () =>
  editor(async ({get,calls,window}) => {
    const grip = get('[data-widget=Sales] .fj-dashboard-grip')
    const destination = get('[data-widget=Stock]')
    const dataTransfer = {setData() {}}
    const fire = (element, type) => act(() => {
      const event = new window.Event(type,{bubbles:true,cancelable:true})
      element.dispatchEvent(Object.assign(event,{dataTransfer}))
    })
    await fire(destination,'drop')
    await fire(grip,'dragstart')
    await fire(grip,'dragend')
    await fire(destination,'drop')
    assert.equal(calls.length,0)
    await fire(grip,'dragstart')
    await fire(destination,'dragover')
    assert.equal(destination.dataset.target,'true')
    await fire(destination,'drop')
    assert.deepEqual(order(document), ['Forecast','Stock','Sales'])
    assert.equal(destination.dataset.target,undefined)
  }))

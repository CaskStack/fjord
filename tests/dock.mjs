import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { GlassDock, GlassToast } from '@caskstack/fjord-react'

const render = component => JSDOM.fragment(renderToStaticMarkup(component))

test('glass dock preserves native links and identifies the current location', () => {
  const items = [
    {label:'Home', href:'/', icon:h('svg')},
    {label:'Metrics', href:'#metrics'},
  ]
  const dock = current => render(h(GlassDock,{label:'Navigation', items, current})).firstChild
  const nav = dock('#metrics')
  assert.equal(nav.tagName, 'NAV')
  assert.equal(nav.getAttribute('aria-label'), 'Navigation')
  assert.deepEqual([...nav.querySelectorAll('a')].map(a => a.getAttribute('href')), ['/', '#metrics'])
  assert.equal(nav.querySelector('[aria-current=location]').textContent, 'Metrics')
  assert.ok(nav.querySelector('[aria-hidden=true] svg'))
  assert.equal(dock('/').querySelector('[aria-current=page]').textContent, 'Home')
  assert.equal(dock('/other').querySelector('[aria-current]'), null)
})

test('glass toast separates the live message from its dismiss button', () => {
  const toast = tone => render(h(GlassToast, {message:'<Draft>', tone, onDismiss() {}}))
  assert.equal(toast('success').querySelector('[role=status]').textContent, '<Draft>')
  assert.equal(toast('error').querySelector('[role=alert]').textContent, '<Draft>')
  assert.equal(toast().querySelector('button[aria-label="Dismiss notification"]').type, 'button')
})

test('toast pauses for hover and focus, persists by default and clears timers on unmount', async t => {
  const {window} = new JSDOM('<div id="root"></div>', {pretendToBeVisual:true})
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.getElementById('root'))
  const calls = []
  const show = (duration, name) => act(() => root.render(h(GlassToast, {
    message:'Draft saved', duration, onDismiss:() => calls.push(name),
  })))
  t.mock.timers.enable({apis:['Date','setTimeout']})
  try {
    await show(1000, 'old')
    const toast = document.querySelector('.fj-glass-toast')
    const button = toast.querySelector('button')
    t.mock.timers.tick(600)
    toast.dispatchEvent(new window.Event('pointerenter'))
    button.focus()
    t.mock.timers.tick(2000)
    toast.dispatchEvent(new window.Event('pointerleave'))
    await show(1000, 'new')
    t.mock.timers.tick(2000)
    assert.deepEqual(calls, [])
    button.blur()
    t.mock.timers.tick(399)
    assert.deepEqual(calls, [])
    t.mock.timers.tick(1)
    assert.deepEqual(calls, ['new'])
    await show(undefined, 'persistent')
    t.mock.timers.tick(50000)
    assert.deepEqual(calls, ['new'])
    button.click()
    assert.deepEqual(calls, ['new','persistent'])
    await show(200, 'unmounted')
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
  t.mock.timers.tick(1000)
  assert.deepEqual(calls, ['new','persistent'])
})

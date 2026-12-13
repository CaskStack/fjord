import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { GlassDialog, GlassDropdown } from '@caskstack/fjord-react'

test('closed glass overlays render meaningful relationships without the browser', () => {
  const fragment = JSDOM.fragment(renderToStaticMarkup(h('div', null,
    h(GlassDropdown, {label: 'Actions', items: [{label:'Edit', disabled:true, onSelect() {}}]}),
    h(GlassDialog, {title:'Edit draft', open:false, onClose() {}}, 'Details'))))
  const trigger = fragment.querySelector('[aria-haspopup=menu]')
  assert.equal(trigger.type, 'button')
  assert.equal(trigger.disabled, true)
  assert.equal(trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(fragment.getElementById(trigger.getAttribute('aria-controls')).hidden, true)
  const box = fragment.querySelector('dialog')
  assert.equal(box.open, false)
  assert.equal(fragment.getElementById(box.getAttribute('aria-labelledby')).textContent, 'Edit draft')
})

test('glass action menus skip disabled choices, wrap and return focus after a dialog', async () => {
  const {window} = new JSDOM('<div id="root"></div><button id="outside">Other</button>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('#root'))
  function Demo() {
    const [open, show] = useState(false)
    return h('div', null,
      h(GlassDropdown, {label:'Actions', items:[
        {label:'Edit', onSelect:() => show(true)},
        {label:'Save', disabled:true, onSelect:() => assert.fail()},
        {label:'Archive', onSelect() {}},
      ]}),
      h(GlassDialog, {open, title:'Edit draft', onClose:() => show(false)}, 'Details'))
  }
  try {
    await act(() => root.render(h(Demo)))
    const trigger = document.querySelector('[aria-haspopup=menu]')
    const [edit,,archive] = document.querySelectorAll('[role=menuitem]')
    const dialog = document.querySelector('dialog')
    const press = key => act(() => document.activeElement.dispatchEvent(
      new window.KeyboardEvent('keydown', { key, bubbles:true, cancelable:true })))
    trigger.focus()
    await press('ArrowUp')
    assert.ok(document.activeElement === archive)
    await press('ArrowDown')
    assert.ok(document.activeElement === edit)
    await press('ArrowDown')
    assert.ok(document.activeElement === archive)
    await press('e')
    assert.ok(document.activeElement === edit)
    await act(() => edit.click())
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(dialog.open, true)
    assert.ok(document.activeElement === dialog.querySelector('button'))
    await press('Escape')
    assert.equal(dialog.open, false)
    assert.ok(document.activeElement === trigger)
    await act(() => trigger.click())
    await press('Escape')
    assert.ok(document.activeElement === trigger)
    await act(() => trigger.click())
    await act(() => document.querySelector('#outside').focus())
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(document.activeElement.id, 'outside')
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.document
    delete globalThis.window
  }
})

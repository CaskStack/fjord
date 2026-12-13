import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {NotificationCenter} from '@caskstack/fjord-react'

for (const controlled of [true,false]) {
  test('notification actions, unread filter and focus in '+(controlled?'controlled':'local')+' mode',async () => {
    const {window} = new JSDOM('<main></main>')
    globalThis.window = window
    globalThis.document = window.document
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const root = createRoot(document.querySelector('main'))
    const items = [{id:'1',title:'Review'}, {id:'2',title:'Ready',read:true}]
    let updated
    const render = data => act(() => root.render(h(NotificationCenter,{
      label:'Updates', [controlled?'items':'defaultItems']: data, onChange:next => {updated=next},
    })))
    const toggle = () => document.querySelector('[aria-pressed]')
    const count = () => document.querySelector('[role=status]').textContent
    try {
      await render(items)
      await act(() => toggle().click())
      assert.equal(document.querySelectorAll('li').length,1)
      await act(() => document.querySelector('li button').click())
      assert.equal(updated[0].read,true)
      assert.equal(items[0].read,undefined)
      if (controlled) {
        assert.equal(count(),'1 unread')
        await render(updated)
      }
      assert.equal(count(),'0 unread')
      assert.equal(document.activeElement,toggle())
      await act(() => toggle().click())
      await act(() => document.querySelector('[aria-label="Dismiss Review"]').click())
      assert.deepEqual(updated,[items[1]])
    } finally {
      await act(() => root.unmount())
      window.close()
      delete globalThis.window
      delete globalThis.document
      delete globalThis.IS_REACT_ACT_ENVIRONMENT
    }
  })
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { SplitPane } from '@caskstack/fjord-react'

async function fixture(props, run) {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('main'))
  const changed = []
  const render = extra => act(() => root.render(h(SplitPane, {
    label:'Folders', primary:h('input'), secondary:'Draft', onSizeChange:n=>changed.push(n), ...props, ...extra,
  })))
  try {
    await render()
    const handle = document.querySelector('[role=separator]')
    const group = document.getElementById(handle.getAttribute('aria-controls'))
    const button = document.querySelector('button')
    const value = () => Number(handle.getAttribute('aria-valuenow'))
    const key = (key, shiftKey=false) => act(() => {
      handle.dispatchEvent(new window.KeyboardEvent('keydown',{key,shiftKey,bubbles:true}))
    })
    await run({handle, group, button, value, key, changed, render})
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('splitter restores its width and preserves content through keyboard and button toggles', () =>
  fixture({defaultSize:35}, async ({handle,group,button,key,value}) => {
    assert.equal(handle.getAttribute('aria-label'),'Folders')
    const input = group.querySelector('input')
    input.value = 'work'
    handle.focus()
    await key('ArrowRight')
    await key('ArrowLeft',true)
    assert.equal(value(),26)
    await key('Enter')
    assert.ok(group.hidden)
    assert.equal(document.activeElement,handle)
    assert.equal(button.getAttribute('aria-expanded'),'false')
    await act(()=>button.click())
    assert.equal(value(),26)
    assert.equal(group.querySelector('input').value,'work')
    await key('End')
    await key('ArrowRight')
    assert.equal(value(),85)
    await key('Home')
    assert.equal(value(),0)
    await key('ArrowRight')
    assert.equal(value(),15)
    await act(()=>document.querySelector('[aria-label="Widen Folders"]').click())
    assert.equal(value(),20)
    await act(()=>document.querySelector('[aria-label="Narrow Folders"]').click())
    assert.equal(value(),15)
  }))

test('controlled splitter reports requested sizes and supports RTL', () =>
  fixture({size:125}, async ({handle,changed,key,render,value,button}) => {
    assert.equal(value(),85)
    handle.style.direction = 'rtl'
    await key('ArrowRight')
    assert.equal(value(),85)
    await render({size:42})
    await key('ArrowLeft')
    await render({size:0})
    await act(()=>button.click())
    assert.deepEqual(changed,[84,43,42])
    assert.equal(value(),0)
  }))

test('pointer resize uses available width, ignores foreign pointers and reverts cancellation', () =>
  fixture({defaultSize:30}, async ({handle,value}) => {
    const rail = handle.parentElement
    Object.defineProperty(rail,'offsetWidth',{value:40})
    Object.defineProperty(rail.parentElement,'clientWidth',{value:1040})
    handle.setPointerCapture = id => assert.equal(id,1)
    const fire = (type,clientX,pointerId=1) => act(() => {
      const event = new window.MouseEvent(type,{clientX,bubbles:true})
      Object.defineProperty(event,'pointerId',{value:pointerId})
      handle.dispatchEvent(event)
    })
    await fire('pointerdown',320)
    await fire('pointermove',520,2)
    assert.equal(value(),30)
    await fire('pointermove',520)
    assert.equal(value(),50)
    await fire('pointercancel',520)
    assert.equal(value(),30)
    await fire('pointerdown',320)
    await fire('pointermove',20)
    await fire('lostpointercapture',20)
    await fire('pointermove',520)
    assert.equal(value(),15)
  }))

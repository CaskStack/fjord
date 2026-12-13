import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {renderToStaticMarkup} from 'react-dom/server'
import {GlassRail, GlassFloatingPanel} from '@caskstack/fjord-react'

test('rail exposes destinations as links, including the active location', () => {
  const items = [{label:'Board', href:'#board', icon:h('svg')},{label:'People', href:'/people'}]
  const nav = JSDOM.fragment(renderToStaticMarkup(h(GlassRail,{items, label:'Areas', current:'#board'}))).firstChild
  assert.equal(nav.localName,'nav')
  assert.ok(nav.classList.contains('fj-glass-rail'))
  assert.equal(nav.getAttribute('aria-label'),'Areas')
  assert.ok(nav.querySelector('[aria-hidden=true] svg'))
  assert.equal(nav.querySelector('[aria-current=location]').textContent,'Board')
  assert.equal(nav.lastChild.getAttribute('href'),'/people')
  assert.equal(renderToStaticMarkup(h(GlassRail,{items:[],label:'None'})),'')
})

test('floating panels associate independent trigger, title and content IDs before hydration', () => {
  const node = JSDOM.fragment(renderToStaticMarkup(h('main',null,...['Stats','Help'].map(label =>
    h(GlassFloatingPanel,{label,trigger:'Open '+label},'Body')))))
  const buttons = node.querySelectorAll('[aria-haspopup=dialog]')
  assert.equal(buttons.length,2)
  for (const button of buttons) {
    const box = node.getElementById(button.getAttribute('aria-controls'))
    assert.equal(button.type,'button')
    assert.equal(button.getAttribute('aria-expanded'),'false')
    assert.equal(box.hidden,true)
    assert.equal(node.getElementById(box.getAttribute('aria-labelledby')).textContent,button.textContent.slice(5))
  }
})

test('floating panel fallback preserves edits and restores focus on explicit dismissal', async () => {
  const {window} = new JSDOM('<main></main><button>Outside</button>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('main'))
  const events = []
  try {
    await act(() => root.render(h(GlassFloatingPanel,{
      label:'Quick note',trigger:'Write',onOpenChange:value => events.push(value),
    },h('input',{type:'checkbox'}))))
    const trigger = document.querySelector('[aria-haspopup=dialog]')
    const outside = document.querySelector('body > button')
    const dialog = document.querySelector('[role=dialog]')
    const input = dialog.querySelector('input')
    await act(() => trigger.click())
    assert.equal(document.activeElement,dialog)
    assert.equal(trigger.getAttribute('aria-expanded'),'true')
    input.focus()
    input.checked = true
    await act(() => {input.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))})
    assert.ok(dialog.hidden)
    assert.equal(document.activeElement,trigger)
    await act(() => trigger.click())
    assert.equal(input.checked,true)
    await act(() => dialog.querySelector('[aria-label="Close"]').click())
    assert.equal(document.activeElement,trigger)
    await act(() => trigger.click())
    await act(() => outside.focus())
    assert.equal(document.activeElement,outside)
    assert.ok(dialog.hidden)
    await act(() => trigger.click())
    await act(() => {
      outside.dispatchEvent(new window.Event('pointerdown',{bubbles:true}))
      outside.focus()
    })
    assert.deepEqual(events,[true,false,true,false,true,false,true,false])
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

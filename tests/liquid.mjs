import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { GlassBadge, GlassCheckbox, GlassIconButton, GlassTabs, GlassTextarea } from '@caskstack/fjord-react'

const items = [
  { label: 'Drafts', content: 'Edit' },
  { label: 'Review', content: 'Review', disabled: true },
  { label: 'Archive', content: 'Saved' },
]
const render = node => JSDOM.fragment(renderToStaticMarkup(node))

test('glass form controls keep native semantics, names and submission values', () => {
  const fragment = render(h('form', null,
    h('label', null, h(GlassCheckbox, {defaultChecked:true, name:'flag', value:'star'}), 'Star'),
    h(GlassIconButton, {'aria-label':'Save draft', disabled:true}, '+'),
    h(GlassBadge, {className:'priority'}, 'Urgent'),
    h(GlassTextarea, {'aria-label':'Notes', name:'notes', rows:4, defaultValue:'Read <this>'})))
  const checkbox = fragment.querySelector('input')
  assert.equal(checkbox.type, 'checkbox')
  assert.equal(checkbox.labels[0].textContent, 'Star')
  assert.equal(checkbox.checked, true)
  assert.equal(checkbox.value, 'star')
  assert.equal(checkbox.name, 'flag')
  const button = fragment.querySelector('.fj-liquid-icon')
  assert.equal(button.getAttribute('aria-label'), 'Save draft')
  assert.equal(button.type, 'button')
  assert.equal(button.disabled, true)
  assert.equal(fragment.querySelector('.fj-liquid-badge.priority').textContent, 'Urgent')
  const notes = fragment.querySelector('textarea')
  assert.equal(notes.name, 'notes')
  assert.equal(notes.rows, 4)
  assert.equal(notes.value, 'Read <this>')
})

test('glass tabs preserve unique panel associations and skip an initially disabled tab', () => {
  const markup = render(h('div',null,
    h(GlassTabs,{label:'A', items, defaultIndex:1}),
    h(GlassTabs,{label:'B', items, index:2})))
  const tabs = [...markup.querySelectorAll('[role=tab]')]
  assert.equal(new Set(tabs.map(tab => tab.id)).size, 6)
  assert.deepEqual(tabs.filter(tab => tab.tabIndex === 0).map(tab => tab.textContent), ['Drafts','Archive'])
  for (const tab of tabs) {
    const panel = markup.getElementById(tab.getAttribute('aria-controls'))
    assert.equal(panel.getAttribute('aria-labelledby'), tab.id)
    assert.equal(panel.hidden, tab.getAttribute('aria-selected') === 'false')
  }
})

test('glass tabs wrap in both directions and honor controlled updates', async () => {
  const {window} = new JSDOM('<div id="root"></div>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.getElementById('root'))
  const changes = []
  const show = index => act(() => root.render(h(GlassTabs,{label:'Status', items, index, onChange:i => changes.push(i)})))
  try {
    await show()
    const tabs = document.querySelectorAll('[role=tab]')
    const press = async (from, key, to) => {
      await act(() => tabs[from].dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true})))
      assert.equal(document.activeElement, tabs[to])
      assert.equal(tabs[to].getAttribute('aria-selected'), 'true')
    }
    await press(0, 'ArrowRight', 2)
    await press(2, 'ArrowRight', 0)
    await press(0, 'End', 2)
    await press(2, 'Home', 0)
    await press(0, 'ArrowLeft', 2)
    assert.deepEqual(changes, [2,0,2,0,2])
    await show(0)
    await act(() => tabs[2].click())
    assert.equal(changes.length, 6)
    assert.equal(tabs[0].tabIndex, 0)
    await show(2)
    assert.equal(tabs[2].tabIndex, 0)
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

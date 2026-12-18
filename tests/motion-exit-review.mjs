// Review findings for the motion exit and reorder work. Each test describes behaviour that should hold.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h, act } from 'react'
import { createRoot } from 'react-dom/client'
import { DashboardBuilder, NotificationCenter, KanbanBoard } from '@caskstack/fjord-react'

async function page(run, {transitions = true} = {}) {
  const {window} = new JSDOM('<main></main>', {pretendToBeVisual:true})
  window.matchMedia = query => ({matches:false, media:query, addEventListener() {}, removeEventListener() {}})
  if (transitions) window.document.startViewTransition = function (update) {
    // The browser captures the old state at the next frame, then runs the update.
    const updateCallbackDone = new Promise(frame => setTimeout(frame, 10)).then(update)
    const finished = updateCallbackDone.then(() => new Promise(done => setTimeout(done, 5)))
    return {updateCallbackDone, ready:updateCallbackDone, finished, skipTransition() {}}
  }
  Object.assign(globalThis, {window, document:window.document, IS_REACT_ACT_ENVIRONMENT:true})
  const root = createRoot(window.document.querySelector('main'))
  try {
    await run({window, root, render:element => act(() => root.render(element))})
  } finally {
    try { await act(() => root.unmount()) } catch {}
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}
const settle = (ms = 60) => act(() => new Promise(done => setTimeout(done, ms)))
// A row whose exit fade never ends on its own, as when the panel closes mid-fade.
// The fade settles (is cancelled) once the row leaves the document, as in a browser.
function slowFades() {
  const ends = []
  for (const row of document.querySelectorAll('.fj-notifications li')) row.getAnimations = () => {
    if (!row.hasAttribute('data-fj-leaving')) return []
    let end
    const finished = new Promise((_, reject) => { end = reject })
    ends.push(() => end(new Error('AbortError')))
    return [{transitionProperty:'opacity', finished}]
  }
  return () => { for (const end of ends) end() }
}

test('a notification dismissed just before the center unmounts is still reported', () => page(async ({root, render}) => {
  let items = [{id:'1',title:'One'},{id:'2',title:'Two'}]
  await render(h(NotificationCenter, {label:'Inbox', items, onChange:next => { items = next }}))
  const removed = slowFades()
  document.querySelector('[aria-label="Dismiss One"]').click()
  // The user closes the panel holding the center while the row fades.
  await act(() => root.render(null))
  await act(async () => { removed(); await Promise.resolve() })
  await settle()
  assert.deepEqual(items.map(item => item.id), ['2'], 'the dismissal was lost when the center unmounted')
}))

test('Mark all read under the unread filter only marks the rows the user saw', () => page(async ({render}) => {
  let items = [{id:'1',title:'One'},{id:'2',title:'Two'}]
  const fades = []
  const draw = () => render(h(NotificationCenter, {label:'Inbox', items, onChange:next => { items = next; draw() }}))
  await draw()
  await act(() => document.querySelector('[aria-pressed]').click())
  for (const row of document.querySelectorAll('.fj-notifications li')) row.getAnimations = () => {
    if (!row.hasAttribute('data-fj-leaving')) return []
    let done
    const finished = new Promise(resolve => { done = resolve })
    fades.push(done)
    return [{transitionProperty:'opacity', finished}]
  }
  await act(() => [...document.querySelectorAll('button')].find(b => b.textContent === 'Mark all read').click())
  // A new notification arrives while the rows fade.
  items = [...items, {id:'3',title:'Three'}]
  await draw()
  await act(async () => { for (const done of fades) done(); await Promise.resolve() })
  await settle()
  assert.equal(items.find(item => item.id === '3').read, undefined, 'a notification that arrived during the fade was marked read unseen')
}))

test('two quick dashboard moves both land', () => page(async ({render}) => {
  const widgets = ['One','Two','Three'].map(title => ({id:title, title, content:title}))
  let layout
  await render(h(DashboardBuilder, {label:'Report', widgets, onLayoutChange:next => { layout = next }}))
  await act(() => document.querySelector('[aria-expanded]').click())
  // Two presses before the next frame, e.g. a fast double press of Enter.
  await act(() => document.querySelector('[aria-label="Move Three earlier"]').click())
  await act(() => document.querySelector('[aria-label="Move Three earlier"]').click())
  await settle()
  assert.deepEqual(layout.map(item => item.id), ['Three','One','Two'])
  assert.deepEqual([...document.querySelectorAll('[data-widget]')].map(node => node.dataset.widget), ['Three','One','Two'])
}))

test('two quick kanban moves both land', () => page(async ({render}) => {
  const columns = [{id:'plan',title:'Plan'}]
  const cards = ['A','B','C'].map(id => ({id,columnId:'plan',title:id}))
  let last
  await render(h(KanbanBoard, {label:'Board', columns, defaultCards:cards, onChange:next => { last = next }}))
  await act(() => document.querySelector('[aria-label="Move C up"]').click())
  await act(() => document.querySelector('[aria-label="Move C up"]').click())
  await settle()
  assert.deepEqual(last.map(card => card.id), ['C','A','B'])
}))

test('without the API, two quick dashboard moves both land (control)', () => page(async ({render}) => {
  const widgets = ['One','Two','Three'].map(title => ({id:title, title, content:title}))
  let layout
  await render(h(DashboardBuilder, {label:'Report', widgets, onLayoutChange:next => { layout = next }}))
  await act(() => document.querySelector('[aria-expanded]').click())
  await act(() => document.querySelector('[aria-label="Move Three earlier"]').click())
  await act(() => document.querySelector('[aria-label="Move Three earlier"]').click())
  assert.deepEqual(layout.map(item => item.id), ['Three','One','Two'])
}, {transitions:false}))

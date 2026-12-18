import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h, act } from 'react'
import { createRoot } from 'react-dom/client'
import { KanbanBoard, DashboardBuilder, GlassToast, NotificationCenter } from '@caskstack/fjord-react'

// A page that allows motion: no reduced motion preference and, optionally, the View Transitions API.
async function page(run, {transitions = true, reduce = false, manual = false} = {}) {
  const {window} = new JSDOM('<main></main>', {pretendToBeVisual:true})
  window.matchMedia = query => ({matches:reduce && query.includes('reduce'), media:query, addEventListener() {}, removeEventListener() {}})
  const started = [], captures = []
  if (transitions) window.document.startViewTransition = function (update) {
    const names = [...this.querySelectorAll('[data-fj-reorder]')].map(node => node.style.getPropertyValue('view-transition-name'))
    // The browser captures the old state at the next frame, then runs the update.
    // With manual, the test decides when the capture happens instead of a timer a slow machine can outrun.
    const updateCallbackDone = new Promise(frame => manual ? captures.push(frame) : setTimeout(frame, 10)).then(update)
    const finished = updateCallbackDone.then(() => new Promise(done => setTimeout(done, 5)))
    started.push({names, html:this.documentElement.hasAttribute('data-fj-reordering')})
    return {updateCallbackDone, ready:updateCallbackDone, finished, skipTransition() {}}
  }
  Object.assign(globalThis, {window, document:window.document, IS_REACT_ACT_ENVIRONMENT:true})
  const root = createRoot(window.document.querySelector('main'))
  try {
    await run({window, root, started, capture:() => captures.splice(0).forEach(frame => frame()),
      render:element => act(() => root.render(element))})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

const columns = [{id:'plan',title:'Plan'},{id:'sent',title:'Sent'}]
const cards = ['A','B','C'].map(id => ({id,columnId:'plan',title:id}))
const order = () => [...document.querySelectorAll('li[data-card]')].map(node => node.dataset.card).join('')
const settle = (ms = 60) => act(() => new Promise(done => setTimeout(done, ms)))

test('a kanban move runs inside a view transition with unique per-card names, then clears them', () => page(async ({render, started, capture}) => {
  let changes = 0
  await render(h(KanbanBoard, {label:'Board', columns, defaultCards:cards, onChange() { changes++ }}))
  document.querySelector('[aria-label="Move B up"]').click()
  // The change is reported at once. The old order stays on screen until the transition has captured it.
  assert.equal(changes, 1)
  await act(() => Promise.resolve())
  assert.equal(order(), 'ABC')
  assert.equal(started.length, 1)
  const names = started[0].names
  assert.equal(new Set(names).size, 3)
  for (const name of names) assert.match(name, /^fj-reorder-[a-z0-9]+-\d+$/)
  assert.equal(started[0].html, true)
  capture()
  await settle()
  assert.equal(order(), 'BAC')
  assert.equal(changes, 1)
  assert.equal(document.activeElement, document.querySelector('[aria-label="Move B to"]'))
  assert.equal(document.querySelector('.fj-kanban-status').textContent, 'B moved to Plan, position 1 of 3.')
  await settle(120)
  assert.deepEqual([...document.querySelectorAll('li[data-card]')].map(node => node.getAttribute('style') ?? ''), ['', '', ''])
  assert.equal(document.documentElement.hasAttribute('data-fj-reordering'), false)
}, {manual:true}))

test('a dashboard move runs inside a view transition', () => page(async ({render, started}) => {
  const widgets = ['One','Two'].map(title => ({id:title, title, content:title}))
  await render(h(DashboardBuilder, {label:'Report', widgets}))
  await act(() => document.querySelector('[aria-expanded]').click())
  document.querySelector('[aria-label="Move Two earlier"]').click()
  assert.equal(started.length, 1)
  await settle()
  assert.deepEqual([...document.querySelectorAll('[data-widget]')].map(node => node.dataset.widget), ['Two','One'])
  assert.equal(document.activeElement, document.querySelector('[aria-label="Move Two later"]'))
}))

for (const [name, options, attrs] of [
  ['without the API', {transitions:false}],
  ['under reduced motion', {reduce:true}],
  ['with data-fjord-motion=none on html', {}, ['html','none']],
  ['with data-fjord-motion=reduced on an ancestor', {}, ['main','reduced']],
]) {
  test('a kanban move is instant ' + name, () => page(async ({render, started}) => {
    if (attrs) document.querySelector(attrs[0]).setAttribute('data-fjord-motion', attrs[1])
    await render(h(KanbanBoard, {label:'Board', columns, defaultCards:cards}))
    await act(() => document.querySelector('[aria-label="Move B up"]').click())
    assert.equal(order(), 'BAC')
    assert.equal(started.length, 0)
  }, options))
}

test('a toast waits for its exit transition before onDismiss, and goes at once without one', () => page(async ({window, render}) => {
  const calls = []
  let finish
  const fade = () => ({transitionProperty:'opacity', finished:new Promise(done => { finish = done })})
  const show = message => render(h(GlassToast, {message, onDismiss:() => calls.push(message)}))
  await show('Saved')
  const toast = document.querySelector('.fj-glass-toast')
  toast.getAnimations = () => toast.hasAttribute('data-fj-leaving') ? [fade()] : []
  toast.querySelector('button').click()
  assert.equal(toast.hasAttribute('data-fj-leaving'), true)
  assert.equal(toast.querySelector('[role=status]').textContent, 'Saved')
  assert.deepEqual(calls, [])
  // A second click while leaving does nothing.
  toast.querySelector('button').click()
  finish()
  await act(() => Promise.resolve())
  assert.deepEqual(calls, ['Saved'])

  // New content brings a leaving toast back and cancels the pending dismissal.
  await show('Again')
  toast.querySelector('button').click()
  await show('Third')
  assert.equal(toast.hasAttribute('data-fj-leaving'), false)
  await act(() => Promise.resolve())
  assert.deepEqual(calls, ['Saved'])

  // No running transition, as under reduced motion: onDismiss fires in the same task.
  delete toast.getAnimations
  toast.querySelector('button').click()
  assert.deepEqual(calls, ['Saved','Third'])
  assert.equal(window.document.querySelector('[data-fj-leaving]'), null)
}))

test('notification rows leave after their fade and quick dismissals both land', () => page(async ({render}) => {
  let items = [{id:'1',title:'One'},{id:'2',title:'Two'},{id:'3',title:'Three'}]
  const fades = []
  const draw = () => render(h(NotificationCenter, {label:'Inbox', items, onChange:next => { items = next; draw() }}))
  await draw()
  for (const row of document.querySelectorAll('li')) row.getAnimations = () => {
    if (!row.hasAttribute('data-fj-leaving')) return []
    let done
    const finished = new Promise(resolve => { done = resolve })
    fades.push(done)
    return [{transitionProperty:'opacity', finished}]
  }
  document.querySelector('[aria-label="Dismiss One"]').click()
  assert.equal(document.activeElement, document.querySelector('[aria-pressed]'))
  assert.equal(document.querySelector('li[data-id="1"]').hasAttribute('inert'), true)
  document.querySelector('[aria-label="Dismiss Two"]').click()
  document.querySelector('[aria-label="Dismiss One"]').click()
  assert.equal(fades.length, 2)
  await act(async () => { fades[1](); await Promise.resolve() })
  await act(async () => { fades[0](); await Promise.resolve() })
  assert.deepEqual(items.map(item => item.id), ['3'])
  assert.equal(document.querySelectorAll('li').length, 1)
}))

test('a row whose removal the owner ignores comes back into view', () => page(async ({render}) => {
  const items = [{id:'1',title:'One'}]
  await render(h(NotificationCenter, {label:'Inbox', items, onChange() {}}))
  const row = document.querySelector('li')
  row.getAnimations = () => row.hasAttribute('data-fj-leaving') ? [{transitionProperty:'opacity', finished:Promise.resolve()}] : []
  document.querySelector('[aria-label="Dismiss One"]').click()
  assert.equal(row.hasAttribute('data-fj-leaving'), true)
  await settle(120)
  assert.equal(row.isConnected, true)
  assert.equal(row.hasAttribute('data-fj-leaving'), false)
  assert.equal(row.hasAttribute('inert'), false)
}))

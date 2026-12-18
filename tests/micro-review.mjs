import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {HoldButton, SlideToConfirm} from '@caskstack/fjord-react'

const wait = ms => new Promise(done => setTimeout(done, ms))

async function mount(run) {
  const {window} = new JSDOM('<!doctype html><html><body><main></main></body></html>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  window.HTMLElement.prototype.setPointerCapture = function () {}
  window.HTMLElement.prototype.hasPointerCapture = () => false
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const key = (el, type, key) => {
    const event = new window.KeyboardEvent(type, {key, bubbles:true, cancelable:true})
    act(() => { el.dispatchEvent(event) })
    return event
  }
  const pointer = (el, type, init = {}) => {
    const event = new window.MouseEvent(type, {bubbles:true, cancelable:true, button:0, ...init})
    Object.defineProperty(event, 'isPrimary', {value:true})
    Object.defineProperty(event, 'pointerId', {value:1})
    act(() => { el.dispatchEvent(event) })
  }
  try {
    await run({pointer, show:element => act(() => root.render(element)), find:s => document.querySelector(s), key})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('a HoldButton that becomes disabled mid-hold must not confirm', async () => {
  await mount(async ({show, find, key}) => {
    let confirmed = 0
    const onConfirm = () => confirmed++
    await show(h(HoldButton, {holdMs:40, onConfirm}, 'Delete'))
    const button = find('button')
    key(button, 'keydown', 'Enter')
    assert.equal(button.dataset.state, 'holding')
    // The app disables the action (e.g. a request started or permission was lost).
    await show(h(HoldButton, {holdMs:40, onConfirm, disabled:true}, 'Delete'))
    assert.equal(button.disabled, true)
    await act(() => wait(80))
    assert.equal(confirmed, 0, 'onConfirm ran although the button was disabled before the hold finished')
  })
})

test('SlideToConfirm does not swallow Escape when there is nothing to reset', async () => {
  await mount(async ({show, find, key}) => {
    await show(h(SlideToConfirm, {label:'Slide to send', onConfirm() {}}))
    const thumb = find('[role=slider]')
    assert.equal(thumb.getAttribute('aria-valuenow'), '0')
    const event = key(thumb, 'keydown', 'Escape')
    assert.equal(event.defaultPrevented, false, 'Escape at 0% is preventDefault-ed, so an enclosing dialog or popover cannot close')
  })
})

test('a cancelled drag (pointercancel) past 90% must not confirm SlideToConfirm', async () => {
  await mount(async ({show, find, pointer}) => {
    let confirmed = 0
    await show(h(SlideToConfirm, {label:'Slide', onConfirm:() => confirmed++}))
    const thumb = find('[role=slider]')
    // jsdom has no layout, so the span is 1px and clientX is the fraction of the track.
    pointer(thumb, 'pointerdown', {clientX:0})
    pointer(thumb, 'pointermove', {clientX:.95})
    assert.equal(thumb.getAttribute('aria-valuenow'), '95')
    // The browser takes the gesture over (scroll, system gesture, palm rejection).
    pointer(thumb, 'pointercancel', {clientX:.95})
    assert.equal(confirmed, 0, 'pointercancel is treated like a deliberate release and confirms the destructive action')
  })
})

test('a HoldButton confirmed by a hold that ends off the button returns to idle', async () => {
  await mount(async ({show, find, pointer}) => {
    await show(h(HoldButton, {holdMs:30, onConfirm() {}}, 'Delete'))
    const button = find('button')
    pointer(button, 'pointerdown')
    await act(() => wait(60))
    assert.equal(button.dataset.state, 'done')
    pointer(button, 'pointerleave')
    pointer(document.body, 'pointerup')
    assert.notEqual(button.dataset.state, 'done', 'the fill stays full after the press ended elsewhere')
  })
})

test('a HoldButton whose onConfirm moves focus returns to idle after the key is released', async () => {
  await mount(async ({show, find, key}) => {
    await show(h('div', null, h(HoldButton, {holdMs:30, onConfirm() { document.querySelector('#next').focus() }}, 'Delete'), h('button', {id:'next'}, 'Next')))
    const button = find('.fj-hold')
    button.focus()
    key(button, 'keydown', 'Enter')
    await act(() => wait(60))
    key(find('#next'), 'keyup', 'Enter')
    assert.notEqual(button.dataset.state, 'done', 'the fill stays full; the next hold starts with no visible progress')
  })
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {HoldButton, SlideToConfirm, RollingNumber, playFjordSound, Switch, Slider, RangeSlider} from '@caskstack/fjord-react'

const render = element => JSDOM.fragment('<div>'+renderToStaticMarkup(element)+'</div>').firstChild
const wait = ms => new Promise(done => setTimeout(done, ms))

async function mount(run, html = '<main></main>') {
  const {window} = new JSDOM('<!doctype html><html><body>'+html+'</body></html>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  window.HTMLElement.prototype.setPointerCapture = function () {}
  window.HTMLElement.prototype.hasPointerCapture = () => false
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const fire = (el, event) => act(() => { el.dispatchEvent(event) })
  const key = (el, type, key, init = {}) => fire(el, new window.KeyboardEvent(type, {key, bubbles:true, cancelable:true, ...init}))
  const pointer = (el, type, init = {}) => {
    const event = new window.MouseEvent(type, {bubbles:true, cancelable:true, button:0, ...init})
    Object.defineProperty(event, 'isPrimary', {value:true})
    Object.defineProperty(event, 'pointerId', {value:1})
    return fire(el, event)
  }
  try {
    await run({window, show:element => act(() => root.render(element)), find:s => document.querySelector(s), key, pointer})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('hold button renders a typed button, linked instructions and a mounted status', () => {
  const root = render(h(HoldButton, {onConfirm() {}, tone:'danger'}, 'Delete'))
  const button = root.querySelector('button')
  assert.equal(button.type, 'button')
  assert.equal(button.dataset.state, 'idle')
  assert.equal(button.dataset.tone, 'danger')
  assert.match(button.className, /fj-button fj-hold/)
  assert.equal(button.style.getPropertyValue('--fj-hold-time'), '1000ms')
  // Look the hint up by id directly, so React's generated id needs no selector escaping.
  const hint = [...root.querySelectorAll('[id]')].find(node => node.id === button.getAttribute('aria-describedby'))
  assert.equal(hint?.textContent, 'Press and hold to confirm')
  assert.equal(root.querySelector('[role=status]').textContent, '')
  assert.equal(button.textContent, 'Delete')
  assert.equal(button.querySelector('.fj-hold-fill').getAttribute('aria-hidden'), 'true')
})

test('holding Enter confirms once after holdMs, releasing early cancels and repeats are ignored', async () => {
  await mount(async ({show, find, key}) => {
    let confirmed = 0
    await show(h(HoldButton, {holdMs:40, onConfirm:() => confirmed++}, 'Delete'))
    const button = find('button'), status = find('[role=status]')
    await key(button, 'keydown', 'Enter')
    assert.equal(button.dataset.state, 'holding')
    assert.equal(status.textContent, 'Keep holding')
    await key(button, 'keyup', 'Enter')
    assert.equal(button.dataset.state, 'idle')
    assert.equal(status.textContent, 'Released early. Not confirmed.')
    await act(() => wait(60))
    assert.equal(confirmed, 0)

    await key(button, 'keydown', ' ')
    await key(button, 'keydown', ' ', {repeat:true})
    await act(() => wait(200))
    assert.equal(confirmed, 1)
    assert.equal(button.dataset.state, 'done')
    assert.equal(status.textContent, 'Confirmed')
    await key(button, 'keyup', ' ')
    assert.equal(button.dataset.state, 'idle')
    assert.equal(confirmed, 1)
  })
})

test('a pointer hold confirms, leaving or cancelling the press does not', async () => {
  await mount(async ({show, find, pointer}) => {
    let confirmed = 0
    await show(h(HoldButton, {holdMs:30, onConfirm:() => confirmed++}, 'Delete'))
    const button = find('button')
    await pointer(button, 'pointerdown')
    await pointer(button, 'pointerout')
    await pointer(button, 'pointerleave')
    await act(() => wait(50))
    assert.equal(confirmed, 0)
    await pointer(button, 'pointerdown')
    await pointer(button, 'pointercancel')
    await act(() => wait(50))
    assert.equal(confirmed, 0)
    await pointer(button, 'pointerdown')
    await act(() => wait(200))
    await pointer(button, 'pointerup')
    await act(() => { button.click() })
    assert.equal(confirmed, 1)
    // The click that ends a press never arms the fallback.
    assert.equal(button.dataset.state, 'idle')
  })
})

test('a bare click arms the button and a second activation confirms; holdMs 0 is a plain button', async () => {
  await mount(async ({show, find}) => {
    let confirmed = 0
    await show(h(HoldButton, {onConfirm:() => confirmed++}, 'Delete'))
    const button = find('button')
    await act(() => { button.click() })
    assert.equal(button.dataset.state, 'armed')
    assert.equal(find('[role=status]').textContent, 'Activate again to confirm')
    assert.equal(confirmed, 0)
    await act(() => { button.click() })
    assert.equal(confirmed, 1)
    await show(h(HoldButton, {holdMs:0, onConfirm:() => confirmed++}, 'Delete'))
    await act(() => { find('button').click() })
    assert.equal(confirmed, 2)
    await show(h(HoldButton, {disabled:true, onConfirm:() => confirmed++}, 'Delete'))
    await act(() => { find('button').click() })
    assert.equal(confirmed, 2)
  })
})

test('slide to confirm is a labelled slider that steps, resets and confirms by keyboard', async () => {
  await mount(async ({show, find, key}) => {
    let confirmed = 0
    await show(h(SlideToConfirm, {label:'Slide to send', onConfirm:() => confirmed++}))
    const thumb = find('[role=slider]')
    assert.equal(thumb.getAttribute('aria-label'), 'Slide to send')
    assert.equal(thumb.tabIndex, 0)
    assert.equal(thumb.getAttribute('aria-valuenow'), '0')
    assert.equal(document.getElementById(thumb.getAttribute('aria-describedby')).textContent, 'Slide to the end, or press Enter, to confirm')
    await key(thumb, 'keydown', 'ArrowRight')
    await key(thumb, 'keydown', 'ArrowUp')
    assert.equal(thumb.getAttribute('aria-valuenow'), '50')
    assert.equal(thumb.getAttribute('aria-valuetext'), '50%')
    assert.equal(find('.fj-slide').style.getPropertyValue('--fj-slide-progress'), '0.5')
    await key(thumb, 'keydown', 'ArrowLeft')
    assert.equal(thumb.getAttribute('aria-valuenow'), '25')
    await key(thumb, 'keydown', 'Escape')
    assert.equal(thumb.getAttribute('aria-valuenow'), '0')
    assert.equal(confirmed, 0)
    await key(thumb, 'keydown', 'PageUp')
    await key(thumb, 'keydown', 'PageUp')
    assert.equal(confirmed, 1)
    assert.equal(thumb.getAttribute('aria-valuenow'), '100')
    assert.equal(thumb.getAttribute('aria-valuetext'), 'Confirmed')
    assert.equal(find('[role=status]').textContent, 'Confirmed')
    assert.equal(find('.fj-slide').dataset.state, 'done')
    await key(thumb, 'keydown', 'Escape')
    await key(thumb, 'keydown', 'Enter')
    assert.equal(confirmed, 1)

    await show(h(SlideToConfirm, {key:'b', label:'Slide', onConfirm:() => confirmed++}))
    await key(find('[role=slider]'), 'keydown', 'Enter')
    assert.equal(confirmed, 2)
    await show(h(SlideToConfirm, {key:'c', label:'Slide', disabled:true, onConfirm:() => confirmed++}))
    assert.equal(find('[role=slider]').getAttribute('aria-disabled'), 'true')
    await key(find('[role=slider]'), 'keydown', 'End')
    assert.equal(confirmed, 2)
  })
})

test('slide to confirm follows right to left arrows', async () => {
  await mount(async ({show, find, key}) => {
    await show(h(SlideToConfirm, {label:'Slide', onConfirm() {}}))
    const thumb = find('[role=slider]')
    await key(thumb, 'keydown', 'ArrowLeft')
    assert.equal(thumb.getAttribute('aria-valuenow'), '25')
  }, '<main dir="rtl" style="direction:rtl"></main>')
})

test('a short drag springs back and a full drag confirms', async () => {
  await mount(async ({show, find, pointer}) => {
    let confirmed = 0
    await show(h(SlideToConfirm, {label:'Slide', onConfirm:() => confirmed++}))
    const thumb = find('[role=slider]')
    // jsdom has no layout, so the drag span is one pixel.
    await pointer(thumb, 'pointerdown', {clientX:0})
    assert.equal(find('.fj-slide').dataset.state, 'dragging')
    await pointer(thumb, 'pointermove', {clientX:.4})
    assert.equal(thumb.getAttribute('aria-valuenow'), '40')
    await pointer(thumb, 'pointerup', {clientX:.4})
    assert.equal(find('.fj-slide').dataset.state, 'settling')
    assert.equal(thumb.getAttribute('aria-valuenow'), '0')
    assert.equal(confirmed, 0)
    await pointer(thumb, 'pointerdown', {clientX:0})
    await pointer(thumb, 'pointermove', {clientX:5})
    await pointer(thumb, 'pointerup', {clientX:5})
    assert.equal(confirmed, 1)
    assert.equal(find('.fj-slide').dataset.state, 'done')
  })
})

test('rolling number exposes the plain value and keeps columns by place value', async () => {
  const root = render(h(RollingNumber, {value:-1234.5, format:{minimumFractionDigits:1}, locales:'en-US'}))
  const sr = root.querySelector('.fj-micro-sr')
  assert.equal(sr.textContent, '-1,234.5')
  assert.equal(sr.getAttribute('aria-live'), 'polite')
  assert.equal(root.querySelector('.fj-rolling-digits').getAttribute('aria-hidden'), 'true')
  assert.deepEqual([...root.querySelectorAll('.fj-roll')].map(c => c.style.getPropertyValue('--fj-digit')), ['1','2','3','4','5'])
  assert.deepEqual([...root.querySelectorAll('.fj-roll-mark')].map(c => c.textContent), ['-',',','.'])
  assert.equal(render(h(RollingNumber, {value:5, live:'off'})).querySelector('.fj-micro-sr').getAttribute('aria-live'), 'off')

  await mount(async ({show, find}) => {
    await show(h(RollingNumber, {value:980, locales:'en-US'}))
    const units = [...document.querySelectorAll('.fj-roll')].at(-1)
    await show(h(RollingNumber, {value:1015, locales:'en-US'}))
    assert.equal(find('.fj-micro-sr').textContent, '1,015')
    assert.equal([...document.querySelectorAll('.fj-roll')].at(-1), units)
    assert.equal(units.style.getPropertyValue('--fj-digit'), '5')
  })
})

test('sound stays silent without an explicit opt-in and never plays on mount', async () => {
  await mount(async ({window, show, find}) => {
    let made = 0, tones = 0
    window.AudioContext = class {
      constructor() { made++; this.state = 'running'; this.currentTime = 0; this.destination = {} }
      createGain() { return {gain:{value:1, setValueAtTime() {}, exponentialRampToValueAtTime() {}}, connect: n => n} }
      createOscillator() { return {frequency:{}, connect: n => n, start() { tones++ }, stop() {}} }
    }
    assert.equal(playFjordSound(null), false)
    await show(h('div', null, h(Switch, {label:'Alerts'}), h(HoldButton, {holdMs:0, onConfirm() {}}, 'Go')))
    await act(() => { find('[role=switch]').click() })
    await act(() => { find('.fj-hold').click() })
    assert.equal(made, 0)

    let changes = 0
    await show(h('div', {'data-fjord-sound':'on'},
      h(Switch, {label:'Alerts', onChange:() => changes++}),
      h('div', {'data-fjord-sound':'off'}, h('button', {id:'quiet'}, 'Quiet')),
      h(SlideToConfirm, {label:'Slide', onConfirm() {}})))
    assert.equal(made, 0, 'mounting never creates an audio context')
    await act(() => { find('[role=switch]').click() })
    assert.equal(changes, 1)
    assert.equal(made, 1)
    assert.equal(tones, 2)
    assert.equal(playFjordSound(find('#quiet'), 'confirm'), false)
    assert.equal(playFjordSound(find('[role=switch]'), 'nope'), false)
    assert.equal(playFjordSound(find('[role=switch]'), 'confirm'), true)
    assert.equal(made, 1, 'one context is reused')
    assert.equal(tones, 4)
  })
})

test('sliders stretch past their ends during a drag and only when motion is allowed', async () => {
  await mount(async ({window, show, find, pointer}) => {
    window.HTMLElement.prototype.getBoundingClientRect = () => ({left:0, right:200, top:0, bottom:20, width:200, height:20})
    await show(h('div', null, h(Slider, {label:'Volume'}), h(RangeSlider, {label:'Price'})))
    const input = find('input[type=range]')
    await pointer(input, 'pointerdown', {clientX:190})
    await pointer(window, 'pointermove', {clientX:320})
    const pull = Number(input.style.getPropertyValue('--fj-overdrag'))
    assert.equal(input.hasAttribute('data-fj-overdrag'), true)
    assert.ok(pull > 5 && pull <= 10, String(pull))
    await pointer(window, 'pointermove', {clientX:-90})
    assert.ok(Number(input.style.getPropertyValue('--fj-overdrag')) < -5)
    await pointer(window, 'pointerup')
    assert.equal(input.hasAttribute('data-fj-overdrag'), false)
    assert.equal(input.style.getPropertyValue('--fj-overdrag'), '')

    const rail = find('.fj-interval > div')
    await pointer(find('.fj-interval input'), 'pointerdown', {clientX:10})
    await pointer(window, 'pointermove', {clientX:-40})
    assert.equal(rail.hasAttribute('data-fj-overdrag'), true)
    await pointer(window, 'pointercancel')
    assert.equal(rail.hasAttribute('data-fj-overdrag'), false)

    document.documentElement.dataset.fjordMotion = 'reduced'
    await pointer(input, 'pointerdown', {clientX:190})
    await pointer(window, 'pointermove', {clientX:320})
    assert.equal(input.hasAttribute('data-fj-overdrag'), false)
    await pointer(window, 'pointerup')
  })
})

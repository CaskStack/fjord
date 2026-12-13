import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DatePicker, TimePicker, DateRangePicker } from '@caskstack/fjord-react'

const render = (...inputs) => JSDOM.fragment(renderToStaticMarkup(h('form', {}, ...inputs)))

test('native date and time inputs retain labels, local values and validation constraints', () => {
  const view = render(
    h(DatePicker, {label:'Release', name:'day', defaultValue:'2028-02-29', min:'2028-02-01', max:'2028-03-01', required:true}),
    h(TimePicker, {id:'time', label:'Time', defaultValue:'13:05', min:'09:00', step:900, description:'Local time',
      error:'Use quarter hours.', 'aria-describedby':'policy'}),
  )
  const [day, time] = view.querySelectorAll('input')
  assert.deepEqual([...view.querySelectorAll('label')].map(label => label.control), [day, time])
  assert.equal(day.type, 'date')
  assert.equal(day.value, '2028-02-29')
  assert.equal(day.checkValidity(), true)
  day.value = '2028-03-02'
  assert.equal(day.validity.rangeOverflow, true)
  day.value = ''
  assert.equal(day.validity.valueMissing, true)
  assert.equal(time.type, 'time')
  assert.equal(time.value, '13:05')
  assert.equal(time.validity.stepMismatch, true)
  assert.equal(time.getAttribute('aria-describedby'), 'policy time-help time-error')
  assert.equal(time.getAttribute('aria-invalid'), 'true')
})

test('inclusive date ranges use native validation and share accessible error text', () => {
  const view = render(
    h(DateRangePicker, {label:'Event', startName:'from', endName:'until', description:'Local days',
      defaultValue:{start:'2028-03-01', end:'2028-02-29'}}),
    h(DateRangePicker, {label:'Other', disabled:true}),
  )
  const [from, until, other] = view.querySelectorAll('input')
  assert.notEqual(from.id, other.id)
  assert.equal(from.name, 'from')
  assert.equal(until.name, 'until')
  assert.equal(until.validity.rangeUnderflow, true)
  assert.equal(until.getAttribute('aria-invalid'), 'true')
  assert.equal(until.getAttribute('aria-describedby'), from.getAttribute('aria-describedby'))
  assert.match(view.querySelector('[role=alert]').textContent, /on or after/)
  assert.equal(other.disabled, true)
  until.value = from.value
  assert.equal(until.checkValidity(), true)
})

test('controlled and uncontrolled date ranges report edits and resynchronize after form reset', async () => {
  const {window} = new JSDOM('<form></form>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const form = document.querySelector('form')
  const root = createRoot(form)
  const calls = []
  const initial = {start:'2028-02-01', end:'2028-02-28'}
  function Controlled() {
    const [value, setValue] = useState(initial)
    return h(DateRangePicker, {label:'Window', value, onChange: setValue})
  }
  function edit(input, value) {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value)
    input.dispatchEvent(new window.Event('input', {bubbles:true}))
  }
  try {
    await act(() => root.render(h(DateRangePicker, {label:'Window', min:'2028-01-01',
      defaultValue:initial, onChange: next => calls.push(next)})))
    await act(() => edit(form.elements.start, '2028-02-29'))
    assert.deepEqual(calls, [{start:'2028-02-29', end:initial.end}])
    assert.equal(form.checkValidity(), false)
    assert.ok(form.querySelector('[role=alert]'))
    await act(async () => { form.reset(); await Promise.resolve() })
    assert.equal(form.elements.end.min, initial.start)
    assert.equal(form.checkValidity(), true)
    assert.equal(calls.length, 1)
    await act(() => root.render(h(Controlled)))
    await act(() => edit(form.elements.end, '2028-02-29'))
    assert.deepEqual(Object.fromEntries(new window.FormData(form)), {...initial, end:'2028-02-29'})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.document
    delete globalThis.window
  }
})

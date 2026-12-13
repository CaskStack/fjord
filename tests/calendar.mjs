import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h, act } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Calendar, Scheduler } from '@caskstack/fjord-react'

test('calendar handles leap days and Monday weeks across year boundaries', () => {
  const month = JSDOM.fragment(renderToStaticMarkup(h(Calendar, {value:'2024-02-29'})))
  assert.equal(month.querySelector('[aria-pressed=true]').textContent, '29')
  assert.equal(month.querySelectorAll('[tabindex="0"]').length, 1)
  const week = JSDOM.fragment(renderToStaticMarkup(h(Calendar, {value:'2026-01-01',view:'week'})))
  assert.deepEqual([...week.querySelectorAll('.fj-cal-days button')].map(x=>x.textContent), ['29','30','31','1','2','3','4'])
  assert.throws(() => renderToStaticMarkup(h(Calendar,{value:'2025-02-29'})), RangeError)
})

test('agenda sorts events without mutating input data', () => {
  const events = [
    {id:'a',title:'Review',date:'2026-01-04',time:'13:00'},
    {id:'b',title:'Plan',date:'2026-01-04',time:'08:00'},
  ]
  const agenda = JSDOM.fragment(renderToStaticMarkup(h(Scheduler,{events,defaultView:'agenda'})))
  assert.deepEqual([...agenda.querySelectorAll('time')].map(x=>x.dateTime),['2026-01-04T08:00','2026-01-04T13:00'])
  assert.equal(events[0].id,'a')
})

test('scheduler validates, creates and moves events', async () => {
  const dom = new JSDOM('<main></main>')
  const {window} = dom
  const saved = {window:global.window,document:global.document,FormData:global.FormData,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window, document:window.document,FormData:window.FormData,IS_REACT_ACT_ENVIRONMENT:true})
  window.HTMLDialogElement.prototype.showModal = function(){ this.open = true }
  window.HTMLDialogElement.prototype.close = function(){ this.open = false }
  const { createRoot } = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const get = selector => document.querySelector(selector)
  const click = selector => act(() => get(selector).click())
  let changes
  try {
    await act(() => root.render(h(Scheduler,{defaultDate:'2024-01-31',onEventsChange:events=>{changes=events}})))
    await click('[aria-label="Next month"]')
    await click('.fj-cal-actions .fj-button')
    assert.equal(get('[name=date]').value,'2024-02-29')
    get('[name=title]').value = '   '
    await click('[type=submit]')
    assert.ok(get('[role=alert]'))
    assert.equal(changes,undefined)
    get('[name=title]').value = 'Launch'
    await click('[type=submit]')
    const id = changes[0].id
    await click('.fj-cal-event')
    get('[name=date]').value = '2024-03-01'
    get('[name=time]').value = '08:35'
    await click('[type=submit]')
    assert.deepEqual(changes,[{id,date:'2024-03-01',time:'08:35',title:'Launch'}])
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    dom.window.close()
  }
})

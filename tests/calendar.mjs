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

async function withScheduler(run) {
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
  try {
    await run({root, get, click, window})
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    dom.window.close()
  }
}

test('scheduler validates, creates and moves events', () =>
  withScheduler(async ({root, get, click}) => {
    let changes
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
  }))

test('scheduler accepts only local drags and retains event identity and time across a year boundary', () =>
  withScheduler(async ({root, get, window}) => {
    const event = {id:'one',date:'2026-12-31',time:'13:00',title:'Review'}
    const calls = []
    await act(() => root.render(h(Scheduler,{
      defaultEvents:[event], defaultDate:event.date, defaultView:'week',
      onEventsChange:items=>calls.push(items),
    })))
    const dataTransfer = {setData() {}}
    const drag = (selector, type) => act(() => {
      const e = new window.Event(type, {bubbles:true,cancelable:true})
      Object.assign(e,{dataTransfer})
      get(selector).dispatchEvent(e)
    })
    const day = '[data-date="2027-01-01"]'
    await drag(day,'drop')
    await drag('.fj-cal-event','dragstart')
    await drag(day,'dragover')
    assert.equal(dataTransfer.dropEffect,'move')
    assert.ok(get('[data-drop-target]'))
    await drag('.fj-cal-event','dragend')
    assert.equal(get('[data-drop-target]'), null)
    await drag(day,'drop')
    assert.equal(calls.length,0)
    await drag('.fj-cal-event','dragstart')
    await drag(day,'dragover')
    await drag(day,'drop')
    assert.deepEqual(calls,[[{...event,date:'2027-01-01'}]])
    assert.equal(get(day).getAttribute('aria-pressed'),'true')
    assert.match(get('[role=status]').textContent,/Review moved to .*2027/)
    assert.equal(event.date,'2026-12-31')
  }))

test('day pages through leap day and starts the editor at the chosen hour', () =>
  withScheduler(async ({root,get,click}) => {
    await act(() => root.render(h(Scheduler, {defaultDate:'2024-02-28', defaultView:'day'})))
    await click('[aria-label="Next day"]')
    await click('[aria-label="Add at 18:00"]')
    assert.equal(get('[name=date]').value,'2024-02-29')
    assert.equal(get('[name=time]').value,'18:00')
    get('[name=title]').value = 'Dinner'
    await click('[type=submit]')
    assert.equal(get('.fj-cal-slot:nth-child(19) time').dateTime,'2024-02-29T18:00')
    assert.equal(get('.fj-cal-event').draggable,false)
    await click('[aria-label="Next day"]')
    assert.equal(get('.fj-cal-event'),null)
    await click('[aria-label="Previous day"]')
    assert.match(get('.fj-cal-event').textContent,/Dinner/)
  }))

test('agenda groups by local date, pages by range across years, then drills into day', () =>
  withScheduler(async ({root,get,click,window}) => {
    const events = ['2026-12-28','2027-01-03','2027-01-03','2027-01-04','2027-01-26','2027-01-27']
      .map((date,i) => ({date,id:String(i),title:'Draft ' + i,time:'09:00'}))
    await act(() => root.render(h(Scheduler,{
      defaultDate:'2026-12-28', defaultView:'agenda', defaultAgendaRange:7, events,
    })))
    const count = selector => document.querySelectorAll(selector).length
    assert.equal(count('.fj-cal-group'),2)
    assert.equal(count('.fj-cal-event'),3)
    await click('[aria-label="Next range"]')
    assert.equal(count('.fj-cal-event'),1)
    assert.equal(get('time').dateTime, '2027-01-04T09:00')
    await click('[aria-label="Previous range"]')
    const select = get('.fj-cal-range select')
    await act(() => {
      select.value = '30'
      select.dispatchEvent(new window.Event('change',{bubbles:true}))
    })
    assert.equal(count('.fj-cal-event'),5)
    await click('[aria-label="Show Monday, January 4, 2027"]')
    assert.equal(get('.fj-cal-actions [aria-pressed=true]').textContent,'Day')
    assert.equal(get('time').dateTime,'2027-01-04T09:00')
  }))

test('calendar describes the event count separately from the visible day number', () => {
  const fragment = JSDOM.fragment(renderToStaticMarkup(h(Calendar, {
    value:'2026-12-08', counts:{'2026-12-08':2},
  })))
  const day = fragment.querySelector('[data-date="2026-12-08"]')
  assert.equal(day.textContent,'8')
  assert.equal(day.dataset.count,'2')
  assert.match(day.getAttribute('aria-label'),/December 8, 2026, 2 events/)
})

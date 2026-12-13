import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h, act } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { KanbanBoard } from '@caskstack/fjord-react'

const columns = [{id:'plan',title:'Plan'},{id:'sent',title:'Sent'}]
const cards = ['A','B','C'].map(id => Object.freeze({id,columnId:'plan',title:id,tag:'Email',assignee:'Kai'}))
const props = {columns, label:'Campaigns', defaultCards:cards}

test('kanban renders labelled columns and rejects ambiguous or missing IDs', () => {
  const render = extra => renderToStaticMarkup(h(KanbanBoard,{...props,...extra}))
  const board = JSDOM.fragment(render())
  assert.ok(board.querySelector('[role=group][aria-label=Campaigns]'))
  assert.equal(board.querySelector('[data-column=sent] .fj-kanban-empty').textContent,'No cards')
  assert.equal(board.querySelector('[aria-label="Move A to"]').value,'plan')
  assert.throws(() => render({cards:[...cards, cards[0]]}), RangeError)
  assert.throws(() => render({columns:[columns[1]]}), RangeError)
  assert.throws(() => render({columns:columns.concat(columns)}), RangeError)
})

async function withBoard(run, controlled = false) {
  const {window} = new JSDOM('<main></main>')
  const saved = {window:global.window, document:global.document, IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window, document:window.document, IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const calls = []
  const get = selector => document.querySelector(selector)
  const ids = lane => Array.from(document.querySelectorAll('[data-column='+lane+'] li'), node=>node.dataset.card)
  const select = id => get('[data-card='+id+'] select')
  function transfer() {
    select('B').value = 'sent'
    select('B').dispatchEvent(new window.Event('change',{bubbles:true}))
  }
  try {
    await act(()=>root.render(h(KanbanBoard,{...props,cards:controlled ? cards : undefined,onChange:next=>calls.push(next)})))
    await run({get, ids, select, transfer, calls, window})
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,saved)
    window.close()
  }
}

test('kanban controls reorder, preserve focus and announce a transfer', () =>
  withBoard(async ({get, ids, select, transfer, calls}) => {
    await act(()=>get('[aria-label="Move B up"]').click())
    assert.deepEqual(ids('plan'), ['B','A','C'])
    assert.equal(document.activeElement, select('B'))
    await act(()=>get('[aria-label="Move B down"]').click())
    assert.deepEqual(ids('plan'), ['A','B','C'])
    assert.equal(document.activeElement, get('[aria-label="Move B down"]'))
    await act(transfer)
    assert.deepEqual(ids('plan'), ['A','C'])
    assert.deepEqual(ids('sent'), ['B'])
    assert.equal(document.activeElement, select('B'))
    assert.equal(get('[role=status]').textContent,'B moved to Sent, position 1 of 1.')
    assert.equal(calls.length,3)
    assert.deepEqual(calls[2][2],{...cards[1], columnId:'sent'})
  }))

test('controlled kanban proposes immutable changes and waits for its parent', () =>
  withBoard(async ({transfer, calls, ids, get}) => {
    await act(transfer)
    assert.equal(calls[0][2].columnId,'sent')
    assert.equal(cards[1].columnId,'plan')
    assert.deepEqual(ids('sent'),[])
    assert.equal(get('[role=status]').textContent,'')
  },true))

test('kanban accepts local drops only and inserts before the pointed card', () =>
  withBoard(async ({get, ids, calls, window}) => {
    const source = get('[data-card=C]')
    const lane = get('[data-column=plan]')
    get('[data-card=A]').getBoundingClientRect = () => ({top:0,height:40})
    const dataTransfer = {setData() {}}
    const fire = (node, type) => act(() => {
      const event = new window.Event(type,{bubbles:true,cancelable:true})
      Object.assign(event,{dataTransfer,clientY:10})
      node.dispatchEvent(event)
    })
    await fire(lane,'drop')
    await fire(source,'dragstart')
    await fire(lane,'dragover')
    assert.equal(get('[data-before]').dataset.card,'A')
    await fire(source,'dragend')
    await fire(lane,'drop')
    assert.equal(calls.length,0)
    await fire(source,'dragstart')
    await fire(lane,'drop')
    assert.deepEqual(ids('plan'),['C','A','B'])
    await fire(source,'dragstart')
    await fire(get('[data-column=sent]'),'drop')
    assert.deepEqual(ids('sent'),['C'])
    assert.equal(calls.length,2)
  }))

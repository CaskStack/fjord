import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { VirtualGrid } from '@caskstack/fjord-react'

const rows = Array.from({length:10000}, (_,id) => ({id, count:9999-id}))
const columns = [{key:'id',label:'Number',sortable:false},{key:'count',label:'Count', render:r => '#' + r.count}]
const props = {label:'Counts', rows, columns, height:200, rowHeight:40, overscan:2}

test('virtual grid renders a bounded window and announces total rows including the header', () => {
  const view = JSDOM.fragment(renderToStaticMarkup(h(VirtualGrid,props)))
  const grid = view.querySelector('[role=grid]')
  assert.equal(grid.getAttribute('aria-rowcount'),'10001')
  assert.equal(grid.getAttribute('aria-colcount'),'2')
  assert.equal(grid.querySelectorAll('[role=row]').length,8)
  assert.equal(grid.querySelector('[aria-rowindex="2"]').lastElementChild.textContent,'#9999')
  assert.equal(view.getElementById(grid.getAttribute('aria-activedescendant')).textContent,'Number')
})

test('virtual grid keeps an active cell mounted during keyboard jumps, scrolling, sorting and row removal', async () => {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.querySelector('main'))
  try {
    await act(() => root.render(h(VirtualGrid,props)))
    const grid = document.querySelector('[role=grid]')
    const active = () => document.getElementById(grid.getAttribute('aria-activedescendant'))
    const press = (key,ctrlKey=false) => act(() => {
      grid.dispatchEvent(new window.KeyboardEvent('keydown',{key,ctrlKey,bubbles:true,cancelable:true}))
    })
    grid.focus()
    await press('Enter')
    assert.equal(grid.querySelector('[aria-sort]'),null)
    await press('End',true)
    assert.equal(active().textContent,'#0')
    assert.equal(active().parentNode.getAttribute('aria-rowindex'),'10001')
    await press('PageUp')
    assert.equal(active().textContent,'#4')
    await act(() => {
      grid.scrollTop = 2000
      grid.dispatchEvent(new window.Event('scroll'))
    })
    assert.equal(active().textContent,'#9946')
    assert.ok(grid.querySelectorAll('[role=row]').length <= 10)
    await press('Home',true)
    await press('ArrowRight')
    await press('Enter')
    assert.equal(active().getAttribute('aria-sort'),'ascending')
    assert.equal(grid.querySelector('[aria-rowindex="2"]').lastElementChild.textContent,'#0')
    await act(() => active().click())
    assert.equal(active().getAttribute('aria-sort'),'descending')
    await press('ArrowDown')
    assert.equal(active().textContent,'#9999')
    assert.equal(rows[0].count,9999)
    await press('End',true)
    await act(() => root.render(h(VirtualGrid,{...props,rows:[]})))
    assert.equal(active().getAttribute('role'),'columnheader')
    assert.equal(document.querySelector('[role=status]').textContent,'No rows')
    assert.equal(document.activeElement,grid)
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.window
    delete globalThis.document
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'

test('DataTable sorts numbers, pages, filters and manages row selection', async () => {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const {DataTable} = await import('@caskstack/fjord-react')
  const get = selector => document.querySelector(selector)
  const root = createRoot(get('main'))
  const rows = [{id:1, name:'Spring', n:24}, {id:2, name:'Fall', n:8}, {id:3, name:'Winter', n:103}]
  let selection
  const render = data => act(() => root.render(h(DataTable, {
    caption:'Mail', rows:data, pageSize:2, selectable:true,
    columns:[{key:'name', label:'Name'}, {key:'n', label:'Sent'}],
    onSelectionChange: ids => { selection = ids },
  })))
  const click = selector => act(() => get(selector).click())
  const filter = value => act(() => {
    const field = get('input[type=search]')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(field,value)
    field.dispatchEvent(new window.Event('input', { bubbles:true }))
  })
  try {
    await render(rows)
    assert.equal(get('caption').textContent, 'Mail')
    await click('th:last-child button')
    assert.equal(get('th[aria-sort]').getAttribute('aria-sort'),'ascending')
    assert.equal(get('tbody td:last-child').textContent,'8')
    await click('tbody input')
    assert.deepEqual(selection,[2])
    assert.ok(get('thead input').indeterminate)
    await click('thead input')
    assert.deepEqual(selection,[2,1])
    await click('.fj-table-tools:last-child button:last-child')
    assert.equal(get('tbody td:last-child').textContent,'103')
    assert.equal(get('thead input').checked,false)
    await filter('SPR')
    assert.equal(get('tbody td:last-child').textContent,'24')
    assert.ok(get('thead input').checked)
    await filter('unknown')
    assert.match(get('tbody').textContent,/No matching/)
    assert.ok(get('thead input').disabled)
    await filter('')
    await render(rows.slice(1))
    assert.deepEqual(selection,[2])
    await click('th:last-child button')
    assert.equal(get('tbody td:last-child').textContent,'103')
    assert.deepEqual(rows.map(row => row.id),[1,2,3])
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.document
    delete globalThis.window
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

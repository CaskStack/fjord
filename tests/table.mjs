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

test('opt-in table tools combine exact filters, multi-sort, visibility and cross-page selections', async () => {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const {DataTable} = await import('@caskstack/fjord-react')
  const get = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const button = text => all('button').find(node => node.textContent === text)
  const root = createRoot(get('main'))
  const columns = [{key:'channel', label:'Channel', filterable:true}, {key:'sent', label:'Sent'}]
  const rows = [
    {id:1, channel:'Email', sent:53}, {id:2, channel:'Email', sent:21},
    {id:3, channel:'SMS', sent:17}, {id:4, channel:'Email', sent:7},
    {id:5, channel:'Email test', sent:9},
  ]
  let selection
  const click = node => act(() => node.click())
  const shift = node => act(() => node.dispatchEvent(new window.MouseEvent('click', {bubbles:true, shiftKey:true})))
  const select = (node, text) => act(() => {
    node.value = Array.from(node.options).find(option => option.text === text).value
    node.dispatchEvent(new window.Event('change', {bubbles:true}))
  })
  try {
    await act(() => root.render(h(DataTable, {
      caption:'Campaigns', rows, columns, pageSize:2, pageSizeOptions:[3, 3, 0],
      selectable:true, selectAllMatching:true, columnVisibility:true, multiSort:true,
      onSelectionChange: ids => { selection = ids },
    })))
    const [channel, sent] = all('th button')
    await click(channel)
    await shift(sent)
    assert.equal(get('tbody td:last-child').textContent,'7')
    assert.equal(all('th[aria-sort]').length,1)
    assert.equal(sent.getAttribute('aria-description'),'Sort priority 2, ascending')
    await shift(sent)
    assert.equal(get('tbody td:last-child').textContent,'53')
    await click(button('Clear sorting'))
    await click(button('Next'))
    await click(get('tbody input'))
    assert.deepEqual(selection,[3])
    const [facet, size] = all('select')
    await select(facet,'Email')
    await click(button('Select all matches'))
    assert.deepEqual(selection,[3,1,2,4])
    assert.equal(size.options.length,2)
    await select(size,'3')
    assert.equal(all('tbody tr').length,3)
    await click(button('Clear matching selection'))
    assert.deepEqual(selection,[3])
    await click(get('summary'))
    const [first, second] = all('details input')
    await click(first)
    assert.equal(all('th').length,2)
    assert.ok(second.disabled)
    assert.equal(all('tbody tr').length,3)
    await select(facet,'All')
    assert.equal(get('tbody td:last-child').textContent,'53')
    await click(first)
    assert.equal(second.disabled,false)
    assert.equal(all('th').length,3)
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.document
    delete globalThis.window
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

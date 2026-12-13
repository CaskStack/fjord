import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FileUpload } from '@caskstack/fjord-react'

test('file input has a label, native constraints and linked help and error', () => {
  const html = renderToStaticMarkup(h(FileUpload, {
    label:'Attachments', id:'files', name:'assets[]', required:true,
    multiple:true, accept:'.pdf', error:'Choose a PDF.',
  }))
  const view = JSDOM.fragment(html)
  const input = view.querySelector('input')
  assert.equal(input.type, 'file')
  assert.equal(view.querySelector('label').control, input)
  assert.equal(input.name,'assets[]')
  assert.ok(input.required && input.multiple)
  assert.equal(input.accept,'.pdf')
  assert.equal(input.getAttribute('aria-describedby'),'files-help files-error')
  assert.equal(input.getAttribute('aria-invalid'),'true')
})

test('upload validates batches, removes items, cancels stale progress and resets', async () => {
  const {window} = new JSDOM('<form></form>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  // jsdom lacks writable FileList and DataTransfer.
  window.DataTransfer = class {
    files = []
    items = { add: file => this.files.push(file) }
  }
  const {createRoot} = await import('react-dom/client')
  const form = document.querySelector('form')
  const root = createRoot(form)
  const find = selector => form.querySelector(selector)
  const file = (name,type='text/plain',content='x') => new window.File([content],name,{type})
  const requests = []
  let changed
  try {
    await act(() => root.render(h(FileUpload, {
      label:'Files', accept:'.txt,image/*', multiple:true, maxSize:3, maxFiles:2,
      onChange: files => {changed = files},
      onUpload:(files, ctx) => new Promise((resolve,reject) => requests.push({files,ctx,resolve,reject})),
    })))
    const input = find('input')
    Object.defineProperty(input, 'files', {value:[], writable:true})
    const choose = (...items) => act(() => {
      input.files = items
      input.dispatchEvent(new window.Event('change',{bubbles:true}))
    })
    const click = selector => act(() => find(selector).click())
    const first = file('draft.TXT')
    await choose(first)
    await choose(file('invalid.bin'))
    assert.match(find('[role=alert]').textContent,/accepted file type/)
    assert.deepEqual(input.files,[first])
    await choose(file('long.txt','text/plain','long'))
    assert.match(find('[role=alert]').textContent,/exceeds/)
    const second = file('cover.png','image/png')
    await choose(second)
    assert.deepEqual(input.files,[first,second])
    assert.deepEqual(changed,input.files)
    await choose(file('extra.txt'))
    assert.match(find('[role=alert]').textContent,/at most 2/)
    await click('[aria-label="Remove draft.TXT"]')
    assert.deepEqual(input.files,[second])
    assert.equal(document.activeElement,input)
    await click('.fj-button')
    await act(() => requests[0].ctx.onProgress(105))
    assert.equal(find('progress').value,100)
    await click('.fj-button')
    assert.ok(requests[0].ctx.signal.aborted)
    await click('.fj-button')
    await act(async () => { requests[0].ctx.onProgress(50); requests[0].resolve() })
    assert.equal(find('progress').value,0)
    await act(async () => requests[1].reject(new Error('interrupted')))
    assert.match(find('[role=alert]').textContent,/failed/)
    await click('.fj-button')
    await act(async () => requests[2].resolve())
    assert.equal(find('[role=status]').textContent,'Upload complete.')
    await act(async () => form.reset())
    assert.deepEqual(changed,[])
    assert.equal(find('li'),null)
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

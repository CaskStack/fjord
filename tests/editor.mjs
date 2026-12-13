import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRoot } from 'react-dom/client'
import { RichTextEditor } from '@caskstack/fjord-react'

test('editor exposes read-only semantics, descriptions and errors during SSR', () => {
  const fragment = JSDOM.fragment(renderToStaticMarkup(h(RichTextEditor, {
    id:'post', name:'message', label:'Body', description:'Use plain language.', error:'Too long', readOnly:true,
  })))
  const box = fragment.querySelector('[role=textbox]')
  assert.equal(fragment.getElementById(box.getAttribute('aria-labelledby')).textContent, 'Body')
  assert.equal(box.getAttribute('aria-describedby'), 'post-help post-error')
  assert.equal(box.getAttribute('aria-invalid'), 'true')
  assert.equal(box.getAttribute('aria-readonly'), 'true')
  assert.equal(fragment.querySelector('[role=toolbar]'), null)
  const editable = JSDOM.fragment(renderToStaticMarkup(h(RichTextEditor, {label:'Body', disabled:true})))
  assert.equal(editable.querySelectorAll('[role=toolbar] button:disabled').length, 5)
})

async function withEditor(callback) {
  const {window} = new JSDOM('<form></form>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const form = document.querySelector('form')
  const root = createRoot(form)
  const render = props => act(() => root.render(h(RichTextEditor, {label:'Body',name:'text',...props})))
  try {
    await callback({window,form,render,read:() => new window.FormData(form).get('text')})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.document
    delete globalThis.window
  }
}

test('editor normalizes form HTML, preserves literal pasted text, and resets', () => withEditor(async ({window,form,render,read}) => {
  const changes = []
  await render({defaultValue:'<p class="intro"><b>News</b> <i>today</i><img alt="unused"></p>', onChange:next=>changes.push(next)})
  const box = form.querySelector('[role=textbox]')
  const initial = '<p><strong>News</strong> <em>today</em></p>'
  assert.equal(read(), initial)
  assert.equal(box.innerHTML, initial)
  await act(() => {
    box.focus()
    window.getSelection().selectAllChildren(box)
    const paste = new window.Event('paste', { bubbles:true, cancelable:true })
    Object.defineProperty(paste,'clipboardData',{value:{getData:type=>type==='text/plain' ? '<b>plain</b>' : 'unexpected'}})
    box.dispatchEvent(paste)
    assert.ok(paste.defaultPrevented)
  })
  assert.deepEqual(changes, ['&lt;b&gt;plain&lt;/b&gt;'])
  assert.equal(read(), changes[0])
  await act(async () => { form.reset(); await Promise.resolve() })
  assert.equal(read(), initial)
  assert.equal(box.innerHTML, initial)
}))

test('editor honors controlled updates, selection, keyboard movement and disabled submission', () => withEditor(async ({window,form,render,read}) => {
  await render({value:'A'})
  await render({value:'<p>Revised</p>'})
  const box = form.querySelector('[role=textbox]')
  assert.equal(box.textContent,'Revised')
  const buttons = form.querySelectorAll('button')
  const calls = []
  document.execCommand = name => calls.push([name,window.getSelection().toString()])
  await act(() => {
    box.focus()
    window.getSelection().selectAllChildren(box)
    box.dispatchEvent(new window.KeyboardEvent('keydown',{key:'b',ctrlKey:true,bubbles:true}))
  })
  assert.deepEqual(calls, [['bold','Revised']])
  await act(() => {
    buttons[0].focus()
    buttons[0].dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowLeft', bubbles:true}))
  })
  assert.ok(document.activeElement === buttons[4])
  await render({value:'<p>Revised</p>',disabled:true})
  assert.equal(read(), null)
}))

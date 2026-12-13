import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CommandPalette, GlassNav, FloatingToolbar } from '../packages/react/dist/commands.js'

test('glass regions preserve navigation and toolbar labels', () => {
  const shell = JSDOM.fragment(renderToStaticMarkup(h('div',null,
    h(GlassNav, {label:'Sites'}, h('a',{href:'/'},'Home')),
    h(FloatingToolbar, {label:'Post controls'}, h('button',null,'Share')))))
  assert.ok(shell.querySelector('nav.fj-glass[aria-label=Sites] a'))
  assert.ok(shell.querySelector('.fj-glass [role=toolbar][aria-label="Post controls"] button'))
})

test('palette shortcut, filtering, wrapped selection and dismissal', async () => {
  const {window} = new JSDOM('<div id="root"></div>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const { createRoot } = await import('react-dom/client')
  const root = createRoot(document.getElementById('root'))
  const picked = []
  const items = ['Draft','Review','Send'].map(label => ({
    id: label, label, keywords: label === 'Review' ? ['approval'] : [], onSelect: () => picked.push(label),
  }))
  try {
    await act(()=>root.render(h(CommandPalette, {items,shortcut:true})))
    const dialog = document.querySelector('dialog')
    dialog.showModal = () => { dialog.open = true }
    dialog.close = () => { dialog.open = false }
    const input = dialog.querySelector('[role=combobox]')
    const key = (key, options = {}) => act(()=> {
      document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {key,bubbles:true,...options}))
    })
    const type = text => act(()=> {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,text)
      input.dispatchEvent(new window.Event('input',{bubbles:true}))
    })
    await key('k', {ctrlKey:true})
    assert.equal(dialog.open, true)
    assert.equal(document.activeElement, input)
    await key('ArrowUp')
    assert.equal(document.getElementById(input.getAttribute('aria-activedescendant')).textContent, 'Send')
    await type('no match')
    assert.equal(input.hasAttribute('aria-activedescendant'), false)
    await key('Enter')
    assert.deepEqual(picked,[])
    await type('APPROVAL re')
    assert.equal(dialog.querySelectorAll('[role=option]').length,1)
    await key('Enter')
    assert.deepEqual(picked,['Review'])
    assert.equal(dialog.open,false)
    await act(()=>document.querySelector('button').click())
    assert.equal(input.value,'')
    await act(()=>dialog.querySelector('button').click())
    assert.equal(dialog.open,false)
    assert.deepEqual(picked,['Review'])
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

test('command center prioritizes active scopes and removes stale actions when selection changes', async () => {
  const {CommandCenter} = await import('../packages/react/dist/commands.js')
  const options = activeContexts => {
    const items = [
      {id:'home',label:'Home'},
      {id:'move',label:'Move',contexts:['card','event']},
      {id:'edit',label:'Edit',contexts:['card']},
      {id:'disabled',label:'Hidden',contexts:[]},
    ].map(item=>({...item,onSelect:()=>{}}))
    const ui = JSDOM.fragment(renderToStaticMarkup(h(CommandCenter,{items,activeContexts})))
    return Array.from(ui.querySelectorAll('[role=option]'), el=>el.textContent)
  }
  assert.deepEqual(options(['event','card']),['Move','Edit','Home'])
  assert.deepEqual(options(['event']),['Move','Home'])
  assert.deepEqual(options([]),['Home'])
})

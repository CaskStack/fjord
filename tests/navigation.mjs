import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { Accordion, AppShell, Breadcrumb, Dialog, Drawer, Navbar, Pagination, Sidebar, Tabs } from '../packages/react/dist/navigation.js'

const items = [{label:'Plan',content:'Drafts'}, {label:'Share',content:'Publish'}]
const render = node => JSDOM.fragment(renderToStaticMarkup(node))

test('shell provides a skip target and labeled navigation landmarks', () => {
  const shell = render(h(AppShell, {
    header:h(Navbar,null,'Home'), sidebar:h(Sidebar,null,'Account')
  }, h(Breadcrumb,{items:[{label:'Studio',href:'/'},{label:'Posts'}]})))
  assert.equal(shell.querySelector('a').hash, '#' + shell.querySelector('main').id)
  assert.equal(shell.querySelector('[aria-current=page]').textContent,'Posts')
  assert.equal(shell.querySelectorAll('nav[aria-label]').length,3)
})

test('modal labels and accordion groups are unique across instances', () => {
  const fragment = render(h('div',null,
    h(Dialog,{title:'Edit',trigger:'Show'}),
    h(Drawer,{title:'Options',trigger:'Expand'}),
    h(Accordion,{items}), h(Accordion,{items})))
  const titles = [...fragment.querySelectorAll('dialog')].map(dialog =>
    fragment.getElementById(dialog.getAttribute('aria-labelledby')).textContent)
  assert.deepEqual(titles,['Edit','Options'])
  const names = [...fragment.querySelectorAll('details')].map(item=>item.getAttribute('name'))
  assert.equal(names[0],names[1])
  assert.notEqual(names[0],names[2])
})

test('tabs move keyboard focus cyclically and pagination respects bounds', async () => {
  const {window} = new JSDOM('<div id="root"></div>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const root = createRoot(document.getElementById('root'))
  try {
    let page = 1
    await act(()=>root.render(h('div',null,
      h(Tabs,{items}),h(Pagination,{page,totalPages:3,onPageChange:next=>{page=next}}))))
    const tabs = document.querySelectorAll('[role=tab]')
    await act(()=>tabs[0].dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})))
    assert.equal(document.activeElement,tabs[1])
    assert.equal(tabs[1].getAttribute('aria-selected'),'true')
    assert.equal(document.getElementById(tabs[1].getAttribute('aria-controls')).hidden,false)
    const buttons = document.querySelectorAll('nav button')
    assert.equal(buttons[0].disabled,true)
    buttons[1].click()
    assert.equal(page,2)
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

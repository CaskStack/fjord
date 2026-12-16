import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement as h,act} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {JSDOM} from 'jsdom'
import {WorkspaceShell} from '@caskstack/fjord-workspace'

const items = [{label:'Club',href:'/club',children:[
  {label:'Reports',href:'/reports',children:[{label:'Orders',href:'/orders'}]},
]}]
const props = {label:'Winery',items,current:'/orders',material:'glass'}
test('WorkspaceShell renders nested navigation and the active trail on the server',()=>{
  const dom = JSDOM.fragment(renderToStaticMarkup(h(WorkspaceShell,props,'Orders')))
  assert.ok(dom.querySelector('[data-fjord-material="glass"] main[tabindex="-1"]'))
  assert.equal(dom.querySelectorAll('.fj-ws-side [aria-expanded="true"]').length,2)
  assert.equal(dom.querySelector('.fj-ws-side a[aria-current]').getAttribute('href'),'/orders')
  assert.equal(dom.querySelector('.fj-breadcrumb').textContent,'Club / Reports / Orders')
  const ids = [...dom.querySelectorAll('[id]')].map(el=>el.id)
  assert.equal(new Set(ids).size, ids.length)
  for(const el of dom.querySelectorAll('[aria-controls]'))assert.ok(ids.includes(el.getAttribute('aria-controls')))
})

test('WorkspaceShell supports local routes, native modifier clicks and blocked storage', async()=>{
  const {window}=new JSDOM('<div id="root"></div>',{url:'https://fjord.test/'})
  const before={window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  const descriptor=Object.getOwnPropertyDescriptor(global,'localStorage')
  try {
    Object.assign(global,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
    Object.defineProperty(global,'localStorage',{configurable:true,get(){throw new Error('Storage blocked')}})
    const {createRoot}=await import('react-dom/client')
    const root = createRoot(document.querySelector('#root'))
    let selected
    const shell = current=>h(WorkspaceShell,{...props,current,storageKey:'club',onNavigate:href=>selected=href},'Orders')
    await act(()=>root.render(shell('/orders')))
    const parent=document.querySelector('.fj-ws-side a')
    let intercepted
    document.addEventListener('click',e=>{intercepted=e.defaultPrevented;e.preventDefault()})
    await act(()=>{parent.dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true,metaKey:true}))})
    assert.equal(intercepted,false)
    assert.equal(selected,undefined)
    await act(()=>parent.click())
    assert.equal(intercepted,true)
    assert.equal(selected,'/club')
    assert.equal(document.activeElement.tagName,'MAIN')
    await act(()=>root.render(shell('/club')))
    assert.equal(document.querySelector('.fj-breadcrumb').textContent,'Club')
    await act(()=>document.querySelector('.fj-ws-toggle').click())
    assert.ok(document.querySelector('.fj-ws-side').hidden)
    await act(()=>root.unmount())
  } finally {
    Object.assign(global,before)
    if(descriptor)Object.defineProperty(global,'localStorage',descriptor)
    else delete global.localStorage
    window.close()
  }
})

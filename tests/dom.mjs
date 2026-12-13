import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {mountFjord} from '../packages/dom/index.js'

const setup = (t,markup) => {
  const {window} = new JSDOM('<main>'+markup+'</main><section id="outside"></section>')
  const root = window.document.querySelector('main')
  const ui = mountFjord(root)
  const query = selector => root.querySelector(selector)
  t.after(()=>{ ui.destroy(); window.close() })
  return {window,root,ui,query}
}
const tabs = `<div data-fj-tabs="">
  <div data-fj-tablist="" aria-label="Sections">
    <button data-fj-tab="one">One</button>
    <button disabled="" data-fj-tab="two">Two</button>
    <button data-fj-tab="three" id="original">Three</button>
  </div>
  <div data-fj-panel="" id="one">First</div>
  <div data-fj-panel="" id="two">Second</div>
  <div data-fj-panel="" id="three">Third</div>
</div>`
const tick = () => new Promise(resolve => setTimeout(resolve,0))

test('tabs label panels, wrap, skip disabled controls and restore markup', async t => {
  const {window,root,query,ui} = setup(t,tabs)
  const key = name => window.document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true}))
  const first = query('button')
  const last = query('#original')
  assert.equal(query('#one').getAttribute('aria-labelledby'),first.id)
  assert.equal(query('#three').hidden,true)
  first.focus()
  key('ArrowRight')
  await tick()
  assert.equal(window.document.activeElement,last)
  assert.equal(last.tabIndex,0)
  assert.equal(query('#three').hidden,false)
  key('ArrowRight')
  assert.equal(window.document.activeElement,first)
  key('End')
  assert.equal(window.document.activeElement,last)
  key('Home')
  assert.equal(window.document.activeElement,first)
  last.click()
  assert.equal(last.getAttribute('aria-selected'),'true')
  last.disabled = true
  await tick()
  assert.equal(first.getAttribute('aria-selected'),'true')
  last.disabled = false
  ui.destroy()
  assert.equal(root.innerHTML,tabs)
})

test('dynamic disclosures synchronize multiple buttons and release once per handle', async t => {
  const {root,query,ui} = setup(t,'')
  const shared = mountFjord(root)
  root.innerHTML = '<button data-fj-disclosure="info"><span>Toggle</span></button><button data-fj-disclosure="info">More</button><aside hidden id="info">Details</aside>'
  await tick()
  ui.destroy()
  ui.destroy()
  query('span').click()
  await tick()
  assert.equal(query('aside').hidden,false)
  assert.equal(root.querySelectorAll('button[aria-expanded=true]').length,2)
  shared.destroy()
  assert.equal(query('aside').hidden,true)
  query('button').click()
  assert.equal(query('aside').hidden,true)
  assert.equal(query('[aria-controls]'),null)
})

test('dialogs return focus on close and on final teardown', t => {
  const {window,query,ui} = setup(t,'<button data-fj-open="d">Launch</button><dialog id="d"><button data-fj-close>Cancel</button></dialog>')
  const dialog = query('dialog')
  const trigger = query('button')
  dialog.showModal = () => {dialog.open = true;query('dialog button').focus()}
  dialog.close = () => {dialog.open = false; dialog.dispatchEvent(new window.Event('close'))}
  trigger.click()
  assert.ok(dialog.open)
  query('dialog button').click()
  assert.equal(dialog.open,false)
  assert.equal(window.document.activeElement,trigger)
  trigger.click()
  ui.destroy()
  assert.equal(dialog.open,false)
  assert.equal(window.document.activeElement,trigger)
})

test('scope excludes outside targets, cleans detached groups and supports immediate refresh',async t=>{
  const {window,root,ui,query} = setup(t,'<button data-fj-disclosure="outside">Toggle</button>')
  query('button').click()
  assert.equal(window.document.querySelector('#outside').hidden,false)
  root.innerHTML = tabs
  ui.refresh()
  const group = query('[data-fj-tabs]')
  assert.ok(query('[role=tablist]'))
  group.remove()
  await tick()
  assert.equal(group.outerHTML,tabs)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ActivityPanel } from '@caskstack/fjord-react'

const work = {id:'job-1',revision:2,version:4,progress:50,results:['<draft>'],state:'running'}
const render = props => JSDOM.fragment(renderToStaticMarkup(h(ActivityPanel,{onStart:()=>{},onApprove:()=>{},onCancel:()=>{},...props})))

test('activity presents server progress, escaped results and state-appropriate controls', () => {
  for (const state of ['queued','running','cancelled','approved','failed']) {
    const root = render({job:{...work,state}})
    const active = ['queued','running'].includes(state)
    assert.equal(root.querySelector('button').textContent,active ? 'Cancel review' : 'Start review')
    assert.equal(root.querySelector('progress').value,50)
    assert.equal(root.querySelector('progress').getAttribute('aria-label'),'Review progress')
    assert.equal(root.querySelector('li').textContent,'<draft>')
    assert.equal(root.querySelector('.fj-orb').dataset.state === 'thinking', state === 'running')
    assert.equal(root.querySelector('dialog'),null)
  }
  assert.equal(render({job:{...work,state:'approved'},onStart:undefined}).querySelector('button'),null)
  const idle = render({job:null,busy:true,error:'Try again'})
  assert.equal(idle.querySelector('progress'),null)
  assert.equal(idle.querySelector('[role=alert]').textContent,'Try again')
  assert.equal(idle.querySelector('button').disabled,true)
})

test('approval requires a fresh confirmation for the current version', async () => {
  const {window} = new JSDOM('<div id="root"></div>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.getElementById('root'))
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.HTMLDialogElement.prototype.close = function () { this.open = false }
  const calls = []
  const update = (job,busy=false) => act(()=>root.render(h(ActivityPanel,{
    job,busy,onApprove:()=>calls.push('approve'),onStart:()=>calls.push('start'),onCancel:()=>calls.push('cancel'),
  })))
  const click = name => act(()=>[...document.querySelectorAll('button')].find(b=>b.textContent===name).click())
  try {
    await update(null)
    await click('Start review')
    const complete = {...work,state:'awaiting_approval',progress:100}
    await update(complete)
    await click('Approve results')
    assert.ok(document.querySelector('dialog[open]'))
    await update({...complete,version:5})
    assert.equal(document.querySelector('dialog[open]'),null)
    await click('Approve results')
    await click('Go back')
    assert.deepEqual(calls,['start'])
    await click('Approve results')
    await click('Confirm approval')
    assert.equal(document.querySelector('dialog[open]'),null)
    await update(work,true)
    await click('Cancel review')
    assert.deepEqual(calls,['start','approve'])
    await update(work)
    await click('Cancel review')
    assert.deepEqual(calls,['start','approve','cancel'])
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
})

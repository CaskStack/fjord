import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {AssistantChat} from '@caskstack/fjord-react'

const initialMessages = [{role:'assistant',text:'Choose a report.'}]
const props = {label:'Campaign helper', initialMessages, suggestions:['Show visits','Summarize']}

test('chat renders a labelled transcript, a changeable orb and non-submitting buttons', () => {
  const fragment = JSDOM.fragment(renderToStaticMarkup(h(AssistantChat,{...props,respond:async () => ''})))
  assert.equal(fragment.querySelector('[role=log]').textContent,'AssistantChoose a report.')
  assert.equal(fragment.querySelector('.fj-orb').dataset.appearance,'aurora')
  assert.equal(fragment.querySelectorAll('button:not([type=button])').length,0)
  assert.equal(fragment.querySelector('.fj-chat-compose button').disabled,true)
})

async function withChat(run) {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const calls = []
  const respond = (question,context) => new Promise((resolve,reject) => calls.push({question,...context,resolve,reject}))
  const find = selector => document.querySelector(selector)
  const click = text => act(() => [...document.querySelectorAll('button')].find(b => b.textContent === text).click())
  try {
    await act(() => root.render(h(AssistantChat,{...props,respond})))
    await run({find,click,calls,window})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
  return calls
}

test('chat stops work, ignores late responses and aborts on unmount', async () => {
  const requests = await withChat(async ({find,click,calls,window}) => {
    await act(() => find('.fj-chat-orb').click())
    assert.equal(find('.fj-orb').dataset.appearance,'glacier')
    await click('Show visits')
    assert.equal(find('.fj-orb').dataset.state,'thinking')
    await click('Summarize')
    assert.equal(calls.length,1)
    await click('Stop')
    assert.equal(calls[0].signal.aborted,true)
    await click('Retry')
    await act(async () => calls[0].resolve('Old answer'))
    assert.equal(find('[role=log]').textContent.includes('Old answer'),false)
    assert.equal(find('.fj-orb').dataset.state,'thinking')
    await act(() => find('textarea').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})))
    assert.equal(calls[1].signal.aborted,true)
    await click('Summarize')
    assert.deepEqual(calls[2].history, initialMessages)
  })
  assert.equal(requests[2].signal.aborted,true)
})

test('retry preserves the original question and sends completed exchanges as history', async () => {
  await withChat(async ({find,click,calls}) => {
    await click('Summarize')
    await act(async () => calls[0].reject(new Error('Internal detail')))
    assert.equal(find('.fj-orb').dataset.state,'error')
    assert.equal(find('.fj-chat').textContent.includes('Internal detail'),false)
    await click('Retry')
    assert.equal(calls[1].question,'Summarize')
    await act(async () => calls[1].resolve('<b>Three campaigns</b>'))
    assert.equal(find('[role=log] b'),null)
    assert.equal(find('[role=log]').textContent.includes('<b>Three campaigns</b>'),true)
    await click('Show visits')
    assert.deepEqual(calls[2].history,[...initialMessages,{role:'user',text:'Summarize'},{role:'assistant',text:'<b>Three campaigns</b>'}])
  })
})

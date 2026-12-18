import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {AgentRun, AgentStatus, AgentSteps, ContextMeter, Reasoning, StreamingText, ToolApproval, ToolCall} from '@caskstack/fjord-react'

const render = element => JSDOM.fragment(renderToStaticMarkup(element))
const noop = () => {}

test('status maps each agent state to an orb and shimmers only while working', () => {
  const orbs = {idle:'idle',thinking:'thinking',searching:'searching',calling:'working',writing:'composing',
    waiting:'breathing',done:'success',error:'error',stopped:'idle'}
  for (const [state,orb] of Object.entries(orbs)) {
    const status = render(h(AgentStatus,{state})).firstChild
    assert.equal(status.getAttribute('role'),'status')
    assert.equal(status.querySelector('.fj-orb').dataset.state,orb)
    assert.equal(status.querySelector('[aria-hidden=true] .fj-orb') !== null,true)
    assert.equal(status.querySelector('.fj-shimmer') !== null,['thinking','searching','calling','writing'].includes(state),state)
  }
  const custom = render(h(AgentStatus,{state:'searching',label:'Searching drafts',detail:'12s'})).firstChild
  assert.equal(custom.children[1].textContent,'Searching drafts')
  assert.equal(custom.querySelector('small').textContent,'12s')
})

test('tool calls expand only when there is something to show and serialize JSON', () => {
  const plain = render(h(ToolCall,{name:'ping',state:'running'})).firstChild
  assert.equal(plain.tagName,'DIV')
  assert.equal(plain.dataset.state,'running')
  assert.equal(plain.querySelector('small').textContent,'Running')
  const full = render(h(ToolCall,{name:'search',state:'error',input:{q:'June'},output:'none',error:'Timed out',defaultOpen:true})).firstChild
  assert.equal(full.tagName,'DETAILS')
  assert.equal(full.hasAttribute('open'),true)
  const [input,output] = full.querySelectorAll('pre')
  assert.equal(input.textContent,'{\n  "q": "June"\n}')
  assert.equal(output.textContent,'none')
  assert.equal(input.tabIndex,0)
  assert.equal(full.querySelector('[role=alert]').textContent,'Timed out')
  assert.equal(render(h(ToolCall,{name:'x',state:'done',output:0})).firstChild.querySelector('pre').textContent,'0')
})

test('approval names its group, never submits a form and reports the outcome', () => {
  const pending = render(h(ToolApproval,{title:'Send this email?',tool:'send_email',input:{to:'a@example.com'},
    onApprove:noop,onDeny:noop,onAlways:noop})).firstChild
  const title = pending.querySelector('strong')
  assert.equal(pending.getAttribute('role'),'group')
  assert.equal(pending.getAttribute('aria-labelledby'),title.id)
  assert.deepEqual([...pending.querySelectorAll('button')].map(b=>b.textContent),['Deny','Always allow','Approve'])
  assert.equal(pending.querySelectorAll('button:not([type=button])').length,0)
  const busy = render(h(ToolApproval,{title:'Run?',busy:true,onApprove:noop,onDeny:noop})).firstChild
  assert.equal([...busy.querySelectorAll('button')].every(b=>b.disabled),true)
  for (const [state,text] of [['approved','Approved'],['denied','Denied']]) {
    const settled = render(h(ToolApproval,{title:'Run?',state,onApprove:noop,onDeny:noop})).firstChild
    assert.equal(settled.querySelectorAll('button').length,0)
    assert.equal(settled.querySelector('[role=status]').textContent,text)
  }
})

test('steps count completed work and mark the current step', () => {
  const steps = [{id:'1',title:'Find',state:'done'},{id:'2',title:'Draft',state:'active',detail:'Writing'},
    {id:'3',title:'Send',state:'pending'},{id:'4',title:'Post',state:'skipped'}]
  const plan = render(h(AgentSteps,{label:'Plan',steps})).firstChild
  assert.equal(plan.querySelector('header small').textContent,'1 of 4 done')
  const items = [...plan.querySelectorAll('li')]
  assert.deepEqual(items.map(li=>li.getAttribute('aria-current')),[null,'step',null,null])
  assert.deepEqual(items.map(li=>li.querySelector('.fj-steps-state').textContent),['Completed','In progress','Not started','Skipped'])
  assert.equal(items[1].querySelector('small').textContent,'Writing')
})

test('context meter clamps malformed usage and raises its level near the limit', () => {
  const meter = props => render(h(ContextMeter,props)).firstChild
  const high = meter({used:168000,limit:200000})
  assert.equal(high.getAttribute('role'),'meter')
  assert.equal(high.getAttribute('aria-valuenow'),'84')
  assert.equal(high.getAttribute('aria-valuetext'),'84%, 168K of 200K tokens')
  assert.equal(high.dataset.level,'high')
  assert.equal(meter({used:1,limit:200000}).dataset.level,'ok')
  assert.equal(meter({used:999999,limit:200000}).getAttribute('aria-valuenow'),'100')
  assert.equal(meter({used:999999,limit:200000}).dataset.level,'full')
  for (const props of [{used:5,limit:0},{used:NaN,limit:100},{used:-4,limit:100},{used:1,limit:Infinity}]) {
    assert.equal(meter(props).getAttribute('aria-valuenow'),'0',JSON.stringify(props))
  }
})

async function mount(run) {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  try {
    await run({window, show:element => act(() => root.render(element)), find:selector => document.querySelector(selector)})
  } finally {
    await act(() => root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('streamed text keeps earlier fragments, bounds the DOM and settles to one node', async () => {
  await mount(async ({show,find}) => {
    await show(h(StreamingText,{text:'June',streaming:true}))
    const first = find('.fj-stream span')
    assert.equal(find('.fj-stream').getAttribute('aria-busy'),'true')
    await show(h(StreamingText,{text:'June had',streaming:true}))
    await show(h(StreamingText,{text:'June had 412',streaming:true}))
    assert.deepEqual([...document.querySelectorAll('.fj-stream span')].map(s=>s.textContent),['June',' had',' 412'])
    assert.equal(find('.fj-stream span'),first)
    let text = 'June had 412'
    for (let i=0;i<40;i++) await show(h(StreamingText,{text:text+=' x',streaming:true}))
    assert.equal(document.querySelectorAll('.fj-stream span').length,12)
    assert.equal(find('.fj-stream').textContent,text)
    await show(h(StreamingText,{text:'Rewritten',streaming:true}))
    assert.equal(document.querySelectorAll('.fj-stream span').length,1)
    await show(h(StreamingText,{text:'Rewritten reply'}))
    assert.equal(find('.fj-stream').hasAttribute('aria-busy'),false)
    assert.equal(find('.fj-stream').innerHTML,'<span>Rewritten reply</span>')
  })
})

test('reasoning follows the stream until the reader chooses for themselves', async () => {
  await mount(async ({show,find}) => {
    const view = props => show(h(Reasoning,props,'Check June first.'))
    await view({streaming:true})
    assert.equal(find('details').open,true)
    assert.equal(find('summary').textContent,'Thinking')
    await view({seconds:1})
    assert.equal(find('details').open,false)
    assert.equal(find('summary').textContent,'Thought for 1 second')
    await act(() => find('summary').click())
    assert.equal(find('details').open,true)
    await view({streaming:true})
    await view({seconds:9})
    assert.equal(find('details').open,true)
    assert.equal(find('summary').textContent,'Thought for 9 seconds')
  })
})

test('a run renders every part, routes approvals by id and stops or retries', async () => {
  await mount(async ({show,find,window}) => {
    const calls = []
    const parts = [
      {type:'user',id:'u',text:'Send the summary'},
      {type:'reasoning',id:'r',text:'Find June.',seconds:2},
      {type:'steps',id:'s',label:'Plan',steps:[{id:'1',title:'Find',state:'done'}]},
      {type:'tool',id:'t',name:'search',state:'done',input:{q:'June'}},
      {type:'text',id:'m',text:'Ready to send.'},
      {type:'approval',id:'a',title:'Send?',tool:'send_email'},
    ]
    const run = (state,extra={}) => show(h(AgentRun,{label:'Helper',state,parts,usage:{used:10,limit:100},
      onApprove:id=>calls.push(['approve',id]),onDeny:id=>calls.push(['deny',id]),
      onStop:()=>calls.push(['stop']),onRetry:()=>calls.push(['retry']),...extra}))
    const button = text => [...document.querySelectorAll('button')].find(b=>b.textContent===text)
    await run('waiting')
    assert.deepEqual([...document.querySelectorAll('[data-part]')].map(p=>p.dataset.part),parts.map(p=>p.type))
    assert.equal(find('section').getAttribute('aria-labelledby'),find('header strong').id)
    assert.equal(find('header .fj-agent-status').children[1].textContent,'Waiting for approval')
    assert.equal(find('[role=meter]').getAttribute('aria-valuenow'),'10')
    assert.equal(button('Stop'),undefined)
    assert.equal(find('[role=log]').hasAttribute('aria-busy'),false)
    await act(() => button('Approve').click())
    await act(() => button('Deny').click())
    assert.deepEqual(calls,[['approve','a'],['deny','a']])
    await run('calling',{status:'Searching orders'})
    assert.equal(find('header .fj-agent-status').children[1].textContent,'Searching orders')
    assert.equal(find('[role=log]').getAttribute('aria-busy'),'true')
    await act(() => button('Stop').click())
    await act(() => find('[role=log]').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})))
    assert.deepEqual(calls.slice(2),[['stop'],['stop']])
    assert.equal(button('Retry'),undefined)
    await run('error')
    await act(() => find('[role=log]').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})))
    assert.equal(find('.fj-agent-retry span').textContent,'The agent could not finish.')
    await act(() => button('Retry').click())
    assert.deepEqual(calls.slice(4),[['retry']])
    await run('stopped',{onRetry:undefined})
    assert.equal(find('.fj-agent-retry'),null)
  })
})

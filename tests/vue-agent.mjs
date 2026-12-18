import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as r } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Vue runtime-dom captures document on first import.
const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>')
for (const name of ['window','document','SVGElement','Element','HTMLElement','Node','Document','ShadowRoot','Event','KeyboardEvent']) globalThis[name] = dom.window[name]
const { createApp, h, nextTick, ref } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const V = await import('@caskstack/fjord-vue')
const R = await import('@caskstack/fjord-react')

const root = document.getElementById('app')
function mount(t, render) {
  const app = createApp({ render })
  app.mount(root)
  t.after(() => app.unmount())
}
const click = (text) => [...root.querySelectorAll('button')].find(b => b.textContent === text).click()

// Reduce markup to a comparable tree: sorted attributes, no generated ids, no style whitespace.
function shape(node) {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1) return ''
  const attrs = [...node.attributes].map(a => {
    const value = a.name === 'style' ? a.value.replace(/\s+/g, '').replace(/;$/, '') : /^(id|aria-labelledby)$/.test(a.name) ? '#' : a.value
    return a.name + '=' + value
  }).sort()
  return '<' + node.localName + ' ' + attrs.join(' ') + '>' + [...node.childNodes].map(shape).join('') + '</>'
}
const tree = html => JSDOM.fragment(html.replace(/<!--.*?-->/g, '')).firstChild
const noop = () => {}
const steps = [{ id: '1', title: 'Find', state: 'done' }, { id: '2', title: 'Draft', state: 'active', detail: 'Writing' },
  { id: '3', title: 'Post', state: 'skipped' }]
const parts = [
  { type: 'user', id: 'u', text: 'Send the summary' },
  { type: 'reasoning', id: 'r', text: 'Find June.', seconds: 2 },
  { type: 'steps', id: 's', label: 'Plan', steps },
  { type: 'tool', id: 't', name: 'search', state: 'done', summary: 'June', input: { q: 'June' }, output: 'none' },
  { type: 'text', id: 'm', text: 'Ready to send.' },
  { type: 'approval', id: 'a', title: 'Send?', tool: 'send_email', input: { to: 'a@example.com' } },
]
const cases = [
  ['AgentStatus', { state: 'searching', label: 'Searching drafts', detail: '12s' }, {}],
  ['AgentStatus', { state: 'done' }, {}],
  ['ToolCall', { name: 'ping', state: 'running', summary: 'now' }, {}],
  ['ToolCall', { name: 'search', state: 'error', input: { q: 'June' }, output: 'none', error: 'Timed out', defaultOpen: true }, {}],
  ['ToolApproval', { title: 'Send this email?', tool: 'send_email', input: { to: 'a@example.com' }, description: 'To the club', material: 'solid' }, { onApprove: noop, onDeny: noop, onAlways: noop }],
  ['ToolApproval', { title: 'Run?', state: 'denied' }, { onApprove: noop, onDeny: noop }],
  ['AgentSteps', { label: 'Plan', steps }, {}],
  ['ContextMeter', { used: 168000, limit: 200000 }, {}],
  ['ContextMeter', { used: 5, limit: 0, label: 'Tokens' }, {}],
  ['StreamingText', { text: 'June had 412', streaming: true }, {}],
  ['StreamingText', { text: 'June had 412' }, {}],
  ['Reasoning', { streaming: true }, {}],
  ['Reasoning', { seconds: 3, defaultOpen: true }, {}],
  ['AgentRun', { label: 'Helper', state: 'calling', parts, usage: { used: 10, limit: 100 }, status: 'Searching orders' }, { onStop: noop, onApprove: noop, onDeny: noop }],
  ['AgentRun', { label: 'Helper', state: 'error', parts: parts.slice(0, 1) }, { onRetry: noop }],
]
const body = { Reasoning: 'Check June first.' }

test('each Vue agent component renders the same markup as the React component', async () => {
  for (const [name, props, handlers] of cases) {
    const content = body[name]
    const react = tree(renderToStaticMarkup(r(R[name], { ...props, ...handlers }, content)))
    // Vue takes description as a prop, React as a node: both are plain strings here.
    const vue = tree(await renderToString(createApp({ render: () => h(V['Fjord' + name], { ...props, ...handlers }, content && (() => content)) })))
    assert.equal(shape(vue), shape(react), name + ' ' + JSON.stringify(props))
  }
})

test('approval offers Always allow only when something listens and emits each choice', async t => {
  const calls = []
  mount(t, () => h(V.FjordToolApproval, { title: 'Run?', onApprove: () => calls.push('approve'), onDeny: () => calls.push('deny'), onAlways: () => calls.push('always') }))
  assert.deepEqual([...root.querySelectorAll('button')].map(b => b.textContent), ['Deny', 'Always allow', 'Approve'])
  assert.equal(root.querySelectorAll('button:not([type=button])').length, 0)
  for (const text of ['Approve', 'Deny', 'Always allow']) click(text)
  assert.deepEqual(calls, ['approve', 'deny', 'always'])
})

test('streamed text keeps earlier fragments, bounds the DOM and settles to one node', async t => {
  const state = ref({ text: 'June', streaming: true })
  mount(t, () => h(V.FjordStreamingText, state.value))
  const first = root.querySelector('span')
  const set = async (text, streaming = true) => { state.value = { text, streaming }; await nextTick() }
  await set('June had')
  await set('June had 412')
  assert.deepEqual([...root.querySelectorAll('span')].map(s => s.textContent), ['June', ' had', ' 412'])
  assert.equal(root.querySelector('span'), first)
  let text = 'June had 412'
  for (let i = 0; i < 40; i++) await set(text += ' x')
  assert.equal(root.querySelectorAll('span').length, 12)
  assert.equal(root.firstChild.textContent, text)
  await set('Rewritten')
  assert.equal(root.querySelectorAll('span').length, 1)
  await set('Rewritten reply', false)
  assert.equal(root.firstChild.hasAttribute('aria-busy'), false)
  assert.equal(root.firstChild.innerHTML, '<span>Rewritten reply</span>')
})

test('reasoning follows the stream until the reader chooses for themselves', async t => {
  const props = ref({ streaming: true })
  mount(t, () => h(V.FjordReasoning, props.value, () => 'Check June first.'))
  const details = root.querySelector('details')
  const set = async next => { props.value = next; await nextTick(); await nextTick() }
  assert.equal(details.open, true)
  assert.equal(root.querySelector('summary').textContent, 'Thinking')
  await set({ seconds: 1 })
  assert.equal(details.open, false)
  assert.equal(root.querySelector('summary').textContent, 'Thought for 1 second')
  root.querySelector('summary').click()
  await new Promise(done => setTimeout(done, 10))
  assert.equal(details.open, true)
  await set({ streaming: true })
  await set({ seconds: 9 })
  assert.equal(details.open, true)
  assert.equal(root.querySelector('summary').textContent, 'Thought for 9 seconds')
})

test('a run routes approvals by id and stops or retries', async t => {
  const calls = []
  const state = ref('waiting')
  const events = { onApprove: id => calls.push(['approve', id]), onDeny: id => calls.push(['deny', id]), onStop: () => calls.push(['stop']), onRetry: () => calls.push(['retry']) }
  mount(t, () => h(V.FjordAgentRun, { label: 'Helper', state: state.value, parts, usage: { used: 10, limit: 100 }, ...events }))
  const log = () => root.querySelector('[role=log]')
  const escape = () => log().dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.deepEqual([...root.querySelectorAll('[data-part]')].map(p => p.dataset.part), parts.map(p => p.type))
  assert.equal(root.querySelector('section').getAttribute('aria-labelledby'), root.querySelector('header strong').id)
  assert.equal(root.querySelector('[role=meter]').getAttribute('aria-valuenow'), '10')
  assert.equal(log().hasAttribute('aria-busy'), false)
  escape()
  assert.deepEqual(calls, [])
  click('Approve')
  click('Deny')
  assert.deepEqual(calls, [['approve', 'a'], ['deny', 'a']])
  state.value = 'calling'
  await nextTick()
  assert.equal(log().getAttribute('aria-busy'), 'true')
  click('Stop')
  escape()
  assert.deepEqual(calls.slice(2), [['stop'], ['stop']])
  state.value = 'error'
  await nextTick()
  escape()
  assert.equal(root.querySelector('.fj-agent-retry span').textContent, 'The agent could not finish.')
  click('Retry')
  assert.deepEqual(calls.slice(4), [['retry']])
})

test('a run shows Stop and Retry only when something listens', async t => {
  const state = ref('calling')
  mount(t, () => h(V.FjordAgentRun, { label: 'Helper', state: state.value, parts: [] }))
  assert.equal(root.querySelector('header button'), null)
  state.value = 'stopped'
  await nextTick()
  assert.equal(root.querySelector('.fj-agent-retry'), null)
})

test('Stop, Retry and Always allow follow a listener that is added or removed after mount', async t => {
  const on = ref(false)
  const state = ref('calling')
  const calls = []
  // The key stays and only its value changes, as it does for a template listener bound to state.
  const listen = name => ({ ['on' + name]: on.value ? () => calls.push(name) : undefined })
  mount(t, () => [
    h(V.FjordAgentRun, { label: 'Helper', state: state.value, parts: [], ...listen('Stop'), ...listen('Retry') }),
    h(V.FjordToolApproval, { title: 'Run?', ...listen('Always') }),
  ])
  const texts = () => [...root.querySelectorAll('button')].map(b => b.textContent)
  const escape = () => root.querySelector('section').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.deepEqual(texts(), ['Deny', 'Approve'])
  escape()
  on.value = true
  await nextTick()
  assert.deepEqual(texts(), ['Stop', 'Deny', 'Always allow', 'Approve'])
  click('Stop'); escape(); click('Always allow')
  state.value = 'error'
  await nextTick()
  click('Retry')
  assert.deepEqual(calls, ['Stop', 'Stop', 'Always', 'Retry'])
  on.value = false
  await nextTick()
  assert.deepEqual(texts(), ['Deny', 'Approve'])
})

test('a run follows new output until the reader scrolls up, then again at the end', async t => {
  const list = ref(parts.slice(0, 1))
  mount(t, () => h(V.FjordAgentRun, { label: 'Helper', state: 'writing', parts: list.value }))
  const log = root.querySelector('[role=log]')
  Object.defineProperties(log, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 100, configurable: true } })
  const add = async () => { list.value = [...list.value, { type: 'text', id: 'x' + list.value.length, text: 'More' }]; await nextTick() }
  await add()
  assert.equal(log.scrollTop, 1000)
  // A scroll the reader did not cause (layout clamping) keeps following.
  log.scrollTop = 400
  log.dispatchEvent(new window.Event('scroll'))
  await add()
  assert.equal(log.scrollTop, 1000)
  log.dispatchEvent(new window.Event('wheel'))
  log.scrollTop = 300
  log.dispatchEvent(new window.Event('scroll'))
  await add()
  assert.equal(log.scrollTop, 300)
  log.scrollTop = 900
  log.dispatchEvent(new window.Event('scroll'))
  await add()
  assert.equal(log.scrollTop, 1000)
})

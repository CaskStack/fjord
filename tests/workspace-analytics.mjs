import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act,createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {AnalyticsDashboard} from '../packages/workspace/dist/analytics.js'

const props = {
  label:'Activity',
  labels:['Mar','Apr','May'],
  series:[{name:'Visitors',values:[4,6,8]},{name:'Members',values:[1,2,3]}],
  defaultWidgets:[
    {id:'total',title:'Visits',kind:'total',series:'Visitors'},
    {id:'avg',title:'Average visits',kind:'average',series:'Visitors'},
    {id:'members',title:'Recent memberships',kind:'latest',series:'Members'},
    {id:'chart',title:'Breakdown',kind:'area'},
  ],
}
const render = changes=>JSDOM.fragment(renderToStaticMarkup(h(AnalyticsDashboard,{...props,...changes})))
const values = root=>[...root.querySelectorAll('.fj-metric dd')].map(n=>n.textContent)

test('analytics report renders the requested metrics and accessible chart controls on the server',()=>{
  const report=render({storageKey:'offline'})
  assert.deepEqual(values(report),['18','6','3'])
  assert.equal(report.querySelector('input[type=range]').getAttribute('aria-label'),'Inspect Breakdown')
  assert.match(render({labels:[]}).textContent,/No data/)
  assert.match(render({labels:['Mar','Mar','Apr']}).textContent,/distinct labels/)
  assert.match(render({series:[{name:'Visitors',values:[1,2,Infinity]}]}).textContent,/finite/)
  assert.match(render({defaultWidgets:[{id:'x',kind:'total',title:'Test'}]}).textContent,/Check widget/)
  assert.match(render({defaultWidgets:[props.defaultWidgets[0],props.defaultWidgets[0]]}).textContent,/Check widget/)
})

async function mount(run, raw) {
  const {window} = new JSDOM('<main></main>',{url:'https://example.org/'})
  const old = {window:global.window,document:global.document,localStorage:global.localStorage,CustomEvent:global.CustomEvent,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT}
  Object.assign(global,{window,document:window.document,localStorage:window.localStorage,CustomEvent:window.CustomEvent,IS_REACT_ACT_ENVIRONMENT:true})
  const {createRoot} = await import('react-dom/client')
  const root = createRoot(document.querySelector('main'))
  const updates=[]
  const show=(key='report')=>act(()=>root.render(h(AnalyticsDashboard,{...props,storageKey:key,onWidgetsChange:next=>updates.push(next)})))
  const get=selector=>document.querySelector(selector)
  const change=(el,value)=>act(()=>{
    el.value=value
    el.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
  const click=selector=>act(()=>get(selector).click())
  try {
    if(raw) localStorage.setItem('report',raw)
    await show()
    await run({show,click,get,updates,change})
  } finally {
    await act(()=>root.unmount())
    Object.assign(global,old)
    window.close()
  }
}

test('shared filters update metrics and charts without persisting data or modifying the source',()=>mount(async ({change,updates,get})=>{
  const [start,end] = document.querySelectorAll('[data-fjord-analytics] select')
  await change(start,'1')
  assert.deepEqual(values(document),['14','7','3'])
  assert.equal(get('input[type=range]').max,'1')
  await change(end,'0')
  assert.equal(start.value,'0')
  assert.deepEqual(values(document),['4','4','1'])
  assert.equal(get('input[type=range]'),null)
  assert.equal(updates.length,0)
  assert.equal(localStorage.length,0)
  assert.deepEqual(props.series[0].values,[4,6,8])
}))

test('widget changes persist a device layout, isolate keys and tolerate malformed storage',()=>mount(async ({show,click,updates,get})=>{
  assert.match(document.body.textContent,/Could not load/)
  await click('.fj-dashboard-bar button')
  await click('[aria-label="Move Visits later"]')
  await click('[aria-label="Full width · Breakdown"]')
  assert.equal(updates.at(-1)[0].id,'avg')
  assert.equal(updates.at(-1).at(-1).wide,true)
  assert.doesNotMatch(localStorage.getItem('report'),/values|labels|Mar/)
  await show('separate')
  assert.equal(get('[data-widget]').dataset.widget,'total')
  await show()
  assert.equal(get('[data-widget]').dataset.widget,'avg')
  assert.equal(get('[data-widget=chart]').dataset.wide,'true')
},'not json'))

test('stale and invalid widget configuration falls back to the current defaults',()=>mount(async ()=>{
  assert.deepEqual(values(document),['18','6','3'])
  assert.match(document.body.textContent,/no longer matches/)
},JSON.stringify({version:1,widgets:[{id:'malformed',title:'Unknown',kind:'total',series:'stale'}]})))

test('saved radar layouts survive incompatible selections and explain missing axes or invalid values',()=>{
  const defaultWidgets=[{id:'axes',kind:'radar',title:'Profile',series:'Visitors',glow:true}]
  for (const [values,message] of [
    [[1,2],/three labels/],[[0,0,0],/above zero/],[[1,-1,2],/nonnegative/],
  ]) {
    const report=render({defaultWidgets,labels:props.labels.slice(0,values.length),series:[{name:'Visitors',values}]})
    assert.match(report.textContent,message)
    assert.equal(report.querySelector('[data-fjord-chart]'),null)
    assert.ok(report.querySelector('[aria-label="Edit Profile"]'))
  }
  const restored=render({defaultWidgets,rangeControls:false})
  assert.ok(restored.querySelector('[data-fjord-chart=radar][data-fjord-finish=glow]'))
  assert.equal(restored.querySelector('select'),null)
})

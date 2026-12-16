import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act,createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { DataGrid } from '@caskstack/fjord-workspace'
import { lines,queryRows,sanitize } from '../packages/workspace/dist/grid-model.js'

const rows = [{id:'a',region:'West',count:4},{id:'b',region:'West',count:2,parent:'a'},{id:'c',region:'East',count:7}]
const columns = [{key:'region',label:'Region'},{key:'count',label:'Cases',aggregate:'sum'}]

test('two-dimensional virtual window is bounded and retains frozen columns',()=>{
  const many = Array.from({length:10000},(_,id)=>({id}))
  const fields = Array.from({length:100},(_,i)=>({key:'col'+i,label:'Col '+i,frozen:i===99}))
  const doc = JSDOM.fragment(renderToStaticMarkup(h(DataGrid,{label:'Lots',height:240,rows:many,columns:fields})))
  const grid = doc.querySelector('[role=grid]')
  assert.equal(grid.getAttribute('aria-rowcount'),'10001')
  assert.equal(grid.getAttribute('aria-colcount'),'100')
  assert.ok(grid.querySelectorAll('[role=row]').length<12)
  assert.ok(grid.querySelectorAll('[role=columnheader]').length<10)
  assert.equal(doc.getElementById(grid.getAttribute('aria-activedescendant')).textContent,'Col 99')
})

test('schema drift, stable multi-sort, grouped totals, cycles and collapsed branches',()=>{
  const view=sanitize({sort:[{key:'deleted'},{key:'region',descending:true},{key:'count'}],
    filters:{deleted:'x',region:'est'},order:['count','count','gone']},columns)
  assert.deepEqual(view.filters,{region:'est'})
  assert.deepEqual(view.order,['count'])
  assert.deepEqual(queryRows(rows,view).map(r=>r.id),['b','a'])
  assert.equal(rows[0].id,'a')
  const grouped=lines(rows,columns,'region',undefined,new Set())
  assert.equal(grouped[0].totals.count,6)
  assert.equal(lines(rows,columns,'region',undefined,new Set([grouped[0].key])).length,3)
  const nested=lines(rows,columns,'','parent',new Set())
  assert.equal(nested[1].level,2)
  assert.equal(lines(rows,columns,'','parent',new Set([nested[0].key])).length,2)
  const cycle=lines([{id:1,p:2},{id:2,p:1}],columns,'','p',new Set())
  assert.equal(cycle.length,2)
})

test('remote pagination and sorting send a query without reordering the supplied page',async()=>{
  const {window}=new JSDOM('<main></main>')
  globalThis.window=window
  globalThis.document=window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT=true
  const root=createRoot(document.querySelector('main'))
  const sent=[]
  try {
    await act(()=>root.render(h(DataGrid,{label:'Lots',rows,columns,server:{page:1,pageSize:3,total:9,onQuery:q=>sent.push(q)}})))
    await act(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Next page').click())
    assert.equal(sent[0].page,2)
    await act(()=>document.querySelector('[role=columnheader]').click())
    assert.deepEqual(sent[1],{page:0,pageSize:3,filters:{},sort:[{key:'region',descending:false}]})
    assert.equal(document.querySelector('[role=gridcell]').textContent,'West')
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.window
    delete globalThis.document
  }
})

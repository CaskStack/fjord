import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Autocomplete, MultiSelect } from '@caskstack/fjord-react'

const options = [
  {value:'a',label:'Apple'},
  {value:'b',label:'Blackberry',disabled:true},
  {value:'c',label:'Cranberry'},
]

test('choice fields label their comboboxes and only submit distinct available values', () => {
  const view = JSDOM.fragment(renderToStaticMarkup(h('form', {},
    h(Autocomplete, {label:'Fruit',options,name:'fruit',defaultValue:'a',description:'Choose',error:'Required'}),
    h(MultiSelect, {label:'Basket',options,name:'basket',defaultValue:['a','a','b','z','c']}),
  )))
  const [one,two] = view.querySelectorAll('input[role=combobox]')
  assert.notEqual(one.id, two.id)
  assert.equal(one.value, 'Apple')
  assert.equal(one.labels[0].textContent, 'Fruit')
  assert.equal(one.getAttribute('aria-describedby'),one.id + '-help ' + one.id + '-error')
  assert.equal(one.getAttribute('aria-invalid'),'true')
  assert.equal(two.labels[0].textContent, 'Basket')
  assert.deepEqual([...view.querySelectorAll('input[name=basket]')].map(el=>el.value),['a','c'])
})

async function fixture(run) {
  const {window} = new JSDOM('<form></form>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const form = document.querySelector('form')
  const root = createRoot(form)
  const input = () => form.querySelector('input[role=combobox]')
  const key = key => act(()=>{input().dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))})
  const type = value => act(()=>{
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input(),value)
    input().dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  try {
    await run({
      form, input, key, type,
      render: (Component,props) => act(()=>root.render(h(Component,{label:'Fruit',options,name:'fruit',...props}))),
      values: () => new window.FormData(form).getAll('fruit'),
    })
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
    delete globalThis.window
    delete globalThis.document
  }
}

test('autocomplete skips disabled options, validates real selections and supports reset', ()=>
  fixture(async ({form,input,key,type,render,values})=>{
    const changes = []
    await render(Autocomplete,{defaultValue:'a',required:true,onChange:v=>changes.push(v)})
    await act(()=>input().focus())
    await key('ArrowDown')
    await key('ArrowDown')
    const active = document.getElementById(input().getAttribute('aria-activedescendant'))
    assert.equal(active.textContent,'Cranberry')
    await key('Enter')
    assert.deepEqual(values(),['c'])
    assert.equal(input().getAttribute('aria-expanded'),'false')
    await act(()=>form.querySelector('[aria-label="Clear Fruit"]').click())
    await type('black')
    assert.equal(form.checkValidity(),false)
    await key('Enter')
    assert.deepEqual(values(),[])
    await type('nothing')
    assert.equal(form.querySelector('[role=status]').textContent,'No matching options')
    await key('Escape')
    assert.equal(input().value,'')
    await act(async()=>{form.reset(); await Promise.resolve()})
    assert.deepEqual(values(),['a'])
    assert.equal(form.checkValidity(),true)
    assert.deepEqual(changes,['c',''])
  }))

test('multi-select filters, toggles, removes and respects controlled values', ()=>
  fixture(async ({form,input,key,type,render,values})=>{
    await render(MultiSelect,{defaultValue:['a']})
    await act(()=>input().focus())
    await type('BERRY')
    await key('Enter')
    assert.deepEqual(values(),['a','c'])
    assert.equal(input().getAttribute('aria-expanded'),'true')
    await key('Enter')
    assert.deepEqual(values(),['c'])
    await key('Backspace')
    assert.deepEqual(values(),[])
    const calls = []
    await render(MultiSelect,{value:['a','c'],onChange:v=>calls.push(v)})
    await act(()=>form.querySelector('[aria-label="Remove Apple"]').click())
    assert.deepEqual(calls,[['c']])
    assert.deepEqual(values(),['a','c'])
    await render(MultiSelect,{value:['c'],disabled:true})
    assert.deepEqual(values(),[])
    assert.equal(input().disabled,true)
  }))

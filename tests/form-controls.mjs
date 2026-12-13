import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Checkbox, Switch, Select } from '@caskstack/fjord-react'
test('controls retain native form semantics and accessible associations', () => {
  const dom = new JSDOM(renderToStaticMarkup(h('form', {},
    h(Switch,{label:'Notifications',name:'notifications',defaultChecked:true,description:'Optional',error:'Check setting'}),
    h(Checkbox,{label:'Updates',name:'updates',disabled:true}),
    h(Select,{label:'Frequency',name:'frequency',defaultValue:'weekly',required:true},h('option',{value:'daily'},'Daily'),h('option',{value:'weekly'},'Weekly')))))
  const doc = dom.window.document
  for (const label of doc.querySelectorAll('label')) assert.ok(label.control)
  const toggle = doc.querySelector('[role=switch]')
  assert.equal(toggle.type,'checkbox')
  assert.equal(toggle.checked,true)
  assert.equal(toggle.getAttribute('aria-invalid'),'true')
  for (const id of toggle.getAttribute('aria-describedby').split(' ')) assert.ok(doc.getElementById(id))
  assert.equal(doc.querySelector('[name=updates]').disabled,true)
  assert.equal(doc.querySelector('select').required,true)
  assert.deepEqual([...new dom.window.FormData(doc.querySelector('form'))],[['notifications','on'],['frequency','weekly']])
})

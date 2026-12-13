import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import {
  Textarea, Checkbox, RadioGroup, Switch, Select, Field, Label, IconButton,
  ButtonGroup, Spinner, Skeleton, Progress, Badge, Alert, Avatar, Separator
} from '@caskstack/fjord-react'

function render(...children) {
  return JSDOM.fragment(renderToStaticMarkup(h('div', {}, ...children)))
}

test('field labels, descriptions and error references survive server rendering', () => {
  const form = render(
    h(Field, {}, h(Label, {htmlFor:'day'}, 'Day'), h('input', {id:'day'})),
    h(Textarea, {label:'Message', description:'Plain text', error:'Required'}),
    h(Select, {label:'Channel', defaultValue:'sms'},
      h('option', {value:'email'}, 'Email'), h('option', {value:'sms'}, 'SMS')),
  )
  const inputs = form.querySelectorAll('input, textarea, select')
  assert.deepEqual([...form.querySelectorAll('label')].map(label => label.control), [...inputs])
  const ids = inputs[1].getAttribute('aria-describedby').split(' ')
  assert.deepEqual(ids.map(id => form.getElementById(id).textContent), ['Plain text','Required'])
  assert.equal(inputs[1].getAttribute('aria-invalid'), 'true')
  assert.equal(inputs[2].value, 'sms')
})

test('native radio exclusivity and switch and checkbox labels work without JS', () => {
  const form = render(
    h(Checkbox, {label:'Publish'}),
    h(Switch, {label:'Schedule', defaultChecked:true}),
    h(RadioGroup, {label:'Send', name:'send', defaultValue:'now', options:[
      {value:'now', label:'Now'}, {value:'later', label:'Later'}
    ]}),
  )
  const [publish, schedule, now, later] = form.querySelectorAll('input')
  assert.equal(schedule.getAttribute('role'), 'switch')
  assert.equal(now.checked, true)
  for (const input of [publish,schedule,later]) input.labels[0].click()
  assert.deepEqual([publish.checked,schedule.checked,now.checked,later.checked],[true,false,false,true])
})

test('groups, statuses and decorative content preserve semantics', () => {
  const view = render(
    h(ButtonGroup, {label:'Actions'}, h(IconButton, {label:'Add'}, '+')),
    h(Spinner), h(Skeleton), h(Progress, {label:'Sync', value:42}),
    h(Alert, {tone:'danger'}, 'Unable to sync'), h(Badge, {}, 'Draft'),
    h(Avatar, {name:'Test User'}), h(Separator),
  )
  const get = selector => view.querySelector(selector)
  assert.equal(get('[role=group] button').type, 'button')
  assert.equal(get('button').getAttribute('aria-label'), 'Add')
  assert.equal(get('[role=status]').textContent, 'Loading')
  assert.equal(get('.fj-skeleton').getAttribute('aria-hidden'), 'true')
  assert.equal(get('progress').position, 0.42)
  assert.equal(get('[role=alert]').textContent, 'Unable to sync')
  assert.equal(get('.fj-badge').textContent, 'Draft')
  assert.equal(get('[role=img]').textContent, 'TU')
  assert.equal(get('[role=separator]').getAttribute('aria-orientation'), 'horizontal')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, Card, TextField, ThinkingOrb } from '@caskstack/fjord-react'
import { mountOrb } from '@caskstack/fjord-orbs'

const render = component => JSDOM.fragment(renderToStaticMarkup(component))

test('form controls preserve label and validation associations', () => {
  const form = render(h(Card, {glass:true},
    h(TextField, {label:'Name', description:'Required', error:'Missing'}),
    h(Button, {}, 'Cancel')))
  const input = form.querySelector('.fj-glass input')
  assert.equal(form.querySelector('label').control, input)
  assert.equal(input.getAttribute('aria-invalid'), 'true')
  for (const id of input.getAttribute('aria-describedby').split(' ')) assert.ok(form.getElementById(id))
  assert.equal(form.querySelector('button').type, 'button')
})

test('DOM and React orbs announce the same activity', () => {
  const host = new JSDOM('<main>Keep</main>').window.document.querySelector('main')
  const orb = mountOrb(host)
  for (const state of ['idle','thinking','success','error']) {
    orb.update({state})
    const react = render(h(ThinkingOrb,{state})).querySelector('[role=status]')
    assert.equal(orb.element.dataset.state, state)
    assert.equal(react.textContent, orb.element.textContent)
  }
  assert.throws(()=>orb.update({size:0}), RangeError)
  orb.destroy()
  assert.equal(host.textContent,'Keep')
})

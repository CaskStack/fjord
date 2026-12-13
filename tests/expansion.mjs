import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, Badge, Avatar } from '@caskstack/fjord-react'
const render = component => JSDOM.fragment(renderToStaticMarkup(component)).firstElementChild

test('button variants preserve native semantics and loading prevents activation', () => {
  for (const variant of ['primary','secondary','ghost','danger']) {
    const button = render(h(Button,{variant},'Save'))
    assert.equal(button.dataset.variant,variant)
    assert.equal(button.type,'button')
    assert.equal(button.disabled,false)
  }
  const busy = render(h(Button,{loading:true,type:'submit'},'Saving'))
  assert.equal(busy.disabled,true)
  assert.equal(busy.getAttribute('aria-busy'),'true')
  assert.equal(busy.type,'submit')
  assert.equal(render(h(Button,{disabled:true})).disabled,true)
})
test('badge retains text and tone without an unsolicited live region', () => {
  const badge = render(h(Badge,{tone:'success',className:'custom'},'Ready'))
  assert.equal(badge.textContent,'Ready')
  assert.equal(badge.dataset.tone,'success')
  assert.ok(badge.classList.contains('custom'))
  assert.equal(badge.hasAttribute('role'),false)
})
test('avatar exposes a name and supports explicit initials', () => {
  const avatar = render(h(Avatar,{name:'Ada Lovelace'}))
  assert.equal(avatar.getAttribute('role'),'img')
  assert.equal(avatar.getAttribute('aria-label'),'Ada Lovelace')
  assert.equal(avatar.textContent,'AL')
  assert.equal(render(h(Avatar,{name:'Ada Lovelace',initials:'A'})).textContent,'A')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ThinkingOrb } from '@caskstack/fjord-react'
import { mountOrb } from '@caskstack/fjord-orbs'

const reactOrb = props => JSDOM.fragment(
  renderToStaticMarkup(createElement(ThinkingOrb, props))
).querySelector('[role=status]')

test('appearance is optional in both APIs', () => {
  const host = new JSDOM().window.document.body
  const orb = mountOrb(host)
  assert.equal(orb.element.dataset.appearance, undefined)
  assert.equal(reactOrb({}).dataset.appearance, undefined)
  orb.destroy()
})

test('switching appearance preserves state and accessible text', () => {
  const host = new JSDOM().window.document.body
  const orb = mountOrb(host, { appearance: 'glacier', state: 'thinking', label: 'Drafting' })
  assert.equal(orb.element.dataset.appearance, 'glacier')
  for (const appearance of ['aurora', 'glacier', 'plasma']) {
    orb.update({ appearance })
    assert.equal(orb.element.textContent, 'Drafting')
    assert.equal(orb.element.dataset.state, 'thinking')
    for (const element of [orb.element, reactOrb({ appearance })]) {
      assert.equal(element.dataset.appearance, appearance)
    }
  }
  orb.update({ state: 'success', label: null })
  assert.equal(orb.element.dataset.appearance, 'plasma')
  assert.equal(orb.element.textContent, 'Completed')
  orb.destroy()
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ThinkingOrb } from '@caskstack/fjord-react'
import { mountOrb } from '@caskstack/fjord-orbs'

test('React and plain JS expose the same voice and work states', () => {
  const host = new JSDOM().window.document.body
  const orb = mountOrb(host)
  for (const state of ['working', 'connecting', 'solving', 'shaping', 'weaving', 'breathing', 'searching', 'composing', 'listening', 'speaking']) {
    orb.update({ state })
    const html = renderToStaticMarkup(createElement(ThinkingOrb, {state}))
    const react = JSDOM.fragment(html).querySelector('[role=status]')
    for (const el of [orb.element, react]) {
      assert.equal(el.dataset.state, state)
      assert.equal(el.textContent.toLowerCase(), state)
      assert.ok(el.querySelector('.fj-wave[aria-hidden=true]'))
    }
  }
})

test('voice level updates are bounded and leave live announcements alone', () => {
  const host = new JSDOM().window.document.body
  const orb = mountOrb(host, { state: 'speaking', label: 'Reading aloud' })
  const statusText = orb.element.lastChild.firstChild
  for (const [amplitude, expected] of [[-1,0], [0.5,0.5], [2,1], [NaN,0]]) {
    orb.update({ amplitude })
    const html = renderToStaticMarkup(createElement(ThinkingOrb, {state:'speaking', amplitude}))
    for (const el of [orb.element, JSDOM.fragment(html).firstChild]) {
      assert.equal(el.style.getPropertyValue('--fj-amplitude'), String(expected))
    }
    assert.equal(orb.element.lastChild.firstChild, statusText)
    assert.equal(orb.element.textContent, 'Reading aloud')
  }
})

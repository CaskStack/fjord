import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { bindOrbAudio, mountOrb } from '@caskstack/fjord-orbs'

test('audio sampling bounds RMS, tracks FFT changes and preserves status and manual amplitude', () => {
  const {window} = new JSDOM('', { pretendToBeVisual:true })
  const callbacks = new Map()
  let sequence = 0
  window.requestAnimationFrame = cb => {
    callbacks.set(++sequence,cb)
    return sequence
  }
  window.cancelAnimationFrame = id => callbacks.delete(id)
  const media = new window.EventTarget()
  media.matches = false
  window.matchMedia = () => media
  const orb = mountOrb(window.document.body,{appearance:'nebula', state:'speaking', amplitude:.25})
  const node = orb.element.lastChild.firstChild
  let sample = .5
  const analyser = {fftSize:32,getFloatTimeDomainData(buffer) {
    assert.equal(buffer.length,this.fftSize)
    buffer.fill(sample)
  }}
  const step = now => {
    assert.equal(callbacks.size,1)
    const [id,callback] = callbacks.entries().next().value
    callbacks.delete(id)
    callback(now)
    return Number(orb.element.style.getPropertyValue('--fj-amplitude'))
  }
  try {
    const first = bindOrbAudio(orb.element,analyser,{gain:1})
    assert.equal(step(0),.35)
    assert.equal(step(8),.35)
    analyser.fftSize = 64
    sample = 8
    assert.equal(step(33),.805)
    sample = NaN
    assert.ok(step(66) < .805)
    assert.equal(orb.element.lastChild.firstChild,node)
    assert.equal(orb.element.textContent,'Speaking')
    assert.throws(()=>bindOrbAudio(orb.element,analyser,{gain:-1}),RangeError)
    const second = bindOrbAudio(orb.element,analyser)
    first.destroy()
    assert.equal(step(99),0)
    media.matches = true
    media.dispatchEvent(new window.Event('change'))
    assert.equal(callbacks.size,0)
    assert.equal(orb.element.style.getPropertyValue('--fj-amplitude'),'0.25')
    media.matches = false
    media.dispatchEvent(new window.Event('change'))
    sample = .5
    assert.equal(step(133),.7)
    orb.destroy()
    second.destroy()
    assert.equal(callbacks.size,0)
    assert.equal(orb.element.style.getPropertyValue('--fj-amplitude'),'0.25')
  } finally { window.close() }
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {renderToStaticMarkup} from 'react-dom/server'
import {AmbientBackground} from '@caskstack/fjord-react'
import {mountAmbient} from '@caskstack/fjord-orbs'

const render = element => JSDOM.fragment(renderToStaticMarkup(element)).firstChild

test('ambient background is decorative and carries its colors for the CSS fallback', () => {
  const sky = render(h(AmbientBackground,{shader:'fluted',colors:['#010203','#102030','#203040'],
    className:'hero-sky','aria-hidden':false,id:'sky'}))
  assert.equal(sky.tagName,'DIV')
  assert.equal(sky.getAttribute('aria-hidden'),'true')
  assert.equal(sky.className,'fj-ambient hero-sky')
  assert.equal(sky.id,'sky')
  assert.equal(sky.dataset.shader,'fluted')
  assert.equal(sky.childElementCount,0)
  assert.equal(sky.style.getPropertyValue('--fj-ambient-1'),'#010203')
  assert.equal(sky.style.getPropertyValue('--fj-ambient-3'),'#203040')
  // Server markup pads like the renderer: wrap around after the given colours.
  assert.equal(sky.style.getPropertyValue('--fj-ambient-4'),'#010203')
  assert.equal(sky.style.getPropertyValue('--fj-ambient-5'),'#102030')
  const plain = render(h(AmbientBackground))
  assert.equal(plain.dataset.shader,'mesh')
  assert.ok(plain.style.getPropertyValue('--fj-ambient-4'))
})

test('without WebGL2 the renderer keeps the gradient fallback and cleans up', () => {
  const {window} = new JSDOM('<div id="host"></div>')
  const host = window.document.getElementById('host')
  const handle = mountAmbient(host,{shader:'grain',colors:['red','green','blue','gold'],speed:Infinity})
  assert.equal(handle.active,false)
  assert.equal(handle.status,'fallback')
  assert.equal(handle.frames,0)
  assert.equal(host.dataset.ambient,'fallback')
  assert.equal(host.dataset.shader,'grain')
  assert.equal(host.querySelector('canvas'),null)
  assert.equal(host.style.getPropertyValue('--fj-ambient-4'),'gold')
  assert.equal(host.style.getPropertyValue('--fj-ambient-5'),'red')
  handle.update({shader:'nonsense',colors:['#111']})
  assert.equal(host.dataset.shader,'grain')
  assert.equal(host.style.getPropertyValue('--fj-ambient-3'),'#111')
  handle.redraw()
  assert.equal(handle.frames,0)
  handle.destroy()
  assert.equal(host.dataset.ambient,undefined)
  // The host gets back the data-shader it had (none), so the fluted fallback ridges cannot linger.
  assert.equal(host.dataset.shader,undefined)
  handle.update({shader:'mesh'})
  assert.equal(host.dataset.shader,undefined)
})

test('the React wrapper mounts the fallback renderer, follows props and unmounts cleanly', async () => {
  const {window} = new JSDOM('<main><div id="root"></div></main>')
  const saved = {window:globalThis.window,document:globalThis.document}
  Object.assign(globalThis,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true})
  try {
    const container = window.document.getElementById('root')
    const root = createRoot(container)
    await act(() => root.render(h(AmbientBackground,{shader:'mesh',colors:['#000','#111','#222']})))
    const sky = container.firstChild
    assert.equal(sky.dataset.ambient,'fallback')
    assert.equal(sky.getAttribute('aria-hidden'),'true')
    await act(() => root.render(h(AmbientBackground,{shader:'fluted',colors:['#000','#111','#333']})))
    assert.equal(sky.dataset.shader,'fluted')
    assert.equal(sky.style.getPropertyValue('--fj-ambient-3'),'#333')
    await act(() => root.unmount())
    assert.equal(container.childElementCount,0)
  } finally {
    Object.assign(globalThis,saved)
  }
})

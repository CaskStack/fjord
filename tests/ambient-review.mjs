import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {AmbientBackground} from '@caskstack/fjord-react'
import {mountAmbient} from '@caskstack/fjord-orbs'

// A jsdom window with enough of WebGL2 and the observers for mountAmbient to take its canvas path.
function browserish(html = '<main><div id="root"></div></main>') {
  const {window} = new JSDOM(html, {pretendToBeVisual: true})
  const fn = () => ({})
  const gl = new Proxy({}, {get: (_, key) => key === 'getProgramParameter' ? () => true : key === 'getExtension' ? () => null : fn})
  window.HTMLCanvasElement.prototype.getContext = function (kind) { return kind === 'webgl2' ? gl : null }
  window.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}})
  window.IntersectionObserver = class { observe() {} disconnect() {} }
  window.ResizeObserver = class { observe() {} disconnect() {} }
  window.requestAnimationFrame = () => 1
  window.cancelAnimationFrame = () => {}
  return window
}

test('removing the speed prop from AmbientBackground restores the default drift', async () => {
  const window = browserish()
  const saved = {window: globalThis.window, document: globalThis.document}
  Object.assign(globalThis, {window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true})
  try {
    const container = window.document.getElementById('root')
    const root = createRoot(container)
    await act(() => root.render(h(AmbientBackground, {shader: 'mesh', speed: 0})))
    const sky = container.firstChild
    assert.equal(sky.dataset.ambient, 'static')
    // The prop is gone, so the documented default (speed 1) applies again.
    await act(() => root.render(h(AmbientBackground, {shader: 'mesh'})))
    assert.equal(sky.dataset.ambient, 'running')
    await act(() => root.unmount())
  } finally {
    Object.assign(globalThis, saved)
  }
})

test('destroy restores the inline ambient colours the host had before mounting', () => {
  const window = browserish('<div id="host" class="fj-ambient"></div>')
  const host = window.document.getElementById('host')
  const handle = mountAmbient(host, {shader: 'fluted', colors: ['red', 'green', 'blue']})
  handle.destroy()
  // The inline colours mountAmbient wrote are taken back off the host.
  assert.equal(host.style.getPropertyValue('--fj-ambient-1'), '')
})

test('destroy puts back inline ambient colours the host already carried', () => {
  const window = browserish('<div id="host" class="fj-ambient" style="--fj-ambient-2: #abcdef"></div>')
  const host = window.document.getElementById('host')
  const handle = mountAmbient(host, {colors: ['red', 'green', 'blue']})
  assert.equal(host.style.getPropertyValue('--fj-ambient-2'), 'green')
  handle.destroy()
  assert.equal(host.style.getPropertyValue('--fj-ambient-2'), '#abcdef')
  assert.equal(host.style.getPropertyValue('--fj-ambient-4'), '')
})

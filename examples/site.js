import { mountOrb, mountWebGLOrb } from '../packages/orbs/dist/index.js'


const byId = id => document.getElementById(id)
const mode = byId('mode')
function switchTheme() {
  const root = document.documentElement
  const dark = root.dataset.fjordMode === 'dark'
  root.dataset.fjordMode = dark ? 'light' : 'dark'
  mode.textContent = dark ? 'Dark mode' : 'Light mode'
}

mode.onclick = () => {
  if (typeof document.startViewTransition === 'function' && !reducedMotion.matches) {
    document.startViewTransition(switchTheme)
  } else {
    switchTheme()
  }
}

const settings = byId('settings')
const orb = mountOrb(byId('orb'))
const snippet = byId('snippet')
const copy = byId('copy')
const simulate = byId('simulate')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const motions = ['working', 'searching', 'solving', 'listening', 'connecting', 'weaving', 'composing', 'breathing', 'shaping']
const samples = motions.map(state => {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', state[0].toUpperCase() + state.slice(1))
  byId('motions').append(button)
  const sample = mountOrb(button, { appearance: 'dots', state, size: 64 })
  sample.element.setAttribute('aria-hidden', 'true')
  button.append(button.getAttribute('aria-label'))
  button.onclick = () => {
    settings.elements.appearance.value = 'dots'
    settings.elements.state.value = state
    preview()
  }
  return { button, sample, state }
})
let gpu
let sampleTimer
function stopVoice() {
  clearInterval(sampleTimer)
}
function preview() {
  const appearance = settings.elements.appearance.value
  const dots = appearance === 'dots'
  settings.classList.toggle('dots', dots)
  if (!dots && settings.querySelector('.dot-only :checked')) settings.elements.state.value = 'thinking'
  const state = settings.elements.state.value
  for (const item of samples) {
    item.button.setAttribute('aria-pressed', String(dots && item.state === state))
  }
  if (!dots && byId('gpu').disabled) byId('gpu').checked = true
  byId('gpu').disabled = dots
  if (dots) byId('gpu').checked = false
  const size = byId('size').valueAsNumber
  const voice = state === 'listening' || state === 'speaking'
  const amplitude = byId('amplitude').valueAsNumber / 100
  byId('voice').hidden = !voice
  byId('level').value = byId('amplitude').value + '%'
  simulate.disabled = reducedMotion.matches
  if (!voice || reducedMotion.matches) simulate.checked = false
  stopVoice()
  orb.update({ state, appearance, size, amplitude })
  const enhanced = byId('gpu').checked
  if (enhanced && !gpu) gpu = mountWebGLOrb(orb.element)
  if (!enhanced && gpu) {
    gpu.destroy()
    gpu = undefined
  }
  byId('gpu-status').textContent = enhanced && !gpu.active ? 'Using CSS fallback' : ''
  if (simulate.checked && !document.hidden) {
    sampleTimer = setInterval(() => {
      const t = performance.now() / 1000
      const sample = Math.abs(Math.sin(4*t) * Math.cos(11*t))
      orb.update({ amplitude: amplitude * sample })
    }, 60)
  }
  byId('status').textContent = orb.element.textContent
  byId('pixels').value = size + ' px'
  copy.textContent = 'Copy code'
  const code = byId('format').value === 'React'
    ? `import { ThinkingOrb } from '@caskstack/fjord-react'

<ThinkingOrb appearance="${appearance}" state="${state}" size={${size}}${voice ? ` amplitude={${amplitude}}` : ''} />`
    : `import { mountOrb } from '@caskstack/fjord-orbs'

const orb = mountOrb(document.querySelector('#orb'), {
  appearance: '${appearance}', state: '${state}', size: ${size}${voice ? `, amplitude: ${amplitude}` : ''}
})`
  snippet.textContent = !enhanced ? code : byId('format').value === 'React'
    ? `import { mountWebGLOrb } from '@caskstack/fjord-orbs'
${code.replace('<ThinkingOrb ', '<ThinkingOrb ref={attachOrb} ').replace('\n\n', '\n\nfunction attachOrb(element) {\n  const gpu = mountWebGLOrb(element)\n  return () => gpu.destroy()\n}\n\n')}`
    : code.replace('{ mountOrb }','{ mountOrb, mountWebGLOrb }') + '\nconst gpu = mountWebGLOrb(orb.element)\n// On teardown call gpu.destroy() before orb.destroy()'
}
reducedMotion.addEventListener('change', preview)
document.addEventListener('visibilitychange', preview)
settings.oninput = preview
settings.onreset = () => requestAnimationFrame(preview)
byId('format').onchange = preview
preview()

copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(snippet.textContent)
    copy.textContent = 'Copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(snippet)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    copy.textContent = 'Selected for copying'
  }
}

const project = byId('project')
const name = byId('name')
function feedback(message = '', invalid = false) {
  name.setAttribute('aria-invalid', String(invalid))
  byId('feedback').textContent = message
}
project.noValidate = true
project.onsubmit = event => {
  event.preventDefault()
  if (name.value.trim()) feedback('Preview · ' + name.value.trim())
  else {
    feedback('Enter a project name.', true)
    name.focus()
  }
}
project.onreset = name.oninput = () => feedback()

window.addEventListener('pagehide', event => {
  if (!event.persisted) {
    stopVoice()
    gpu?.destroy()
    samples.forEach(({ sample }) => sample.destroy())
    orb.destroy()
  }
})

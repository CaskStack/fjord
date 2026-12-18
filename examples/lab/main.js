import {mountFjord} from '../../packages/dom/index.js'
import {mountGlassControl, observeHighlights, observeLiquidGlass} from '../../packages/glass/dist/index.js'
import {bindOrbAudio, mountOrb, mountWebGLOrb} from '../../packages/orbs/dist/index.js'

const byId = id => document.getElementById(id)
mountFjord(document)
observeLiquidGlass(document)
observeHighlights(document.querySelector('.experiments'))
const scene = byId('scene')
const ctx = scene.getContext('2d')
const appearance = byId('appearance')
const state = byId('orb-state')
const diameter = byId('diameter')
const code = byId('orb-code')
const copyStatus = byId('copy-status')
const settings = () => ({appearance:appearance.value, state:state.value, size:Number(diameter.value)})
const orb = mountOrb(byId('orb'),settings())
const theme = byId('theme')
const effects = byId('effects')
const play = byId('play')
let gpu, playback
let lenses = []
let dusk = true

function paint() {
  const sky = ctx.createLinearGradient(0,0,0,800)
  const colors = dusk ? ['#18184e','#a360ad','#ffc286','#5d57ad','#091738'] : ['#07244b','#057b9a','#bffada','#27899c','#092743']
  colors.forEach((color,i)=>sky.addColorStop([0,.35,.59,.65,1][i],color))
  ctx.fillStyle = sky
  ctx.fillRect(0,0,1000,800)
  if (byId('stars').checked) {
    ctx.fillStyle = '#fffa'
    for(let i=1;i<175;i++) ctx.fillRect((i*491)%1000,(i*i*31)%375,2+i%3,2+i%3)
  }
  const x = Number(byId('sun').value)*10
  ctx.fillStyle = '#fff2c6'
  ctx.beginPath()
  ctx.arc(x,285,108,0,Math.PI*2)
  ctx.fill()
  for(let i=0;i<54;i++) {
    ctx.fillStyle = i%3 ? '#fef8d940' : '#faab854a'
    ctx.fillRect(x-130+Math.sin(i*5)*104,484+i*6,140+Math.sin(i*3)*123,2+i%3)
  }
  for(let layer=0;layer<4;layer++){
    ctx.fillStyle = ['#52397590','#242652aa','#142754de','#071930'][layer]
    for(const side of [0,1]) {
      ctx.save()
      if(side) {ctx.translate(1000,0);ctx.scale(-1,1)}
      const end = 640-110*layer-60*side
      const base = 496+layer*86+side*30
      ctx.beginPath()
      ctx.moveTo(0,base)
      for(let i=0;i<=end;i+=3) {
        const slope = 1-i/end
        const height = 245+70*Math.sin(i*.019+layer*2+side)+12*Math.sin(i*.08)+5*Math.cos(i)
        ctx.lineTo(i,base-height*slope)
      }
      ctx.lineTo(end,base)
      ctx.lineTo(0,base+21)
      ctx.fill()
      ctx.restore()
    }
  }
  for(const lens of lenses) lens.refresh()
}
function glass() {
  lenses.forEach(lens=>lens.destroy())
  lenses = []
  const contrast = theme.value === 'contrast'
  effects.disabled = contrast
  if(effects.checked && !contrast) {
    lenses = [...document.querySelectorAll('.lens')].map(el=>mountGlassControl(el,scene))
  }
  byId('glass-status').textContent = contrast ? 'Solid controls' :
    lenses.some(l=>l.active) ? 'WebGL refraction active' : 'CSS controls'
}
function updateOrb() {
  const options = settings()
  const useGPU = options.appearance !== 'dots' && theme.value !== 'contrast'
  if(!useGPU) {
    gpu?.destroy()
    gpu = null
  }
  orb.update({...options,state:playback?.binding ? 'listening' : options.state})
  if(useGPU && !gpu?.active) gpu = mountWebGLOrb(orb.element)

  // Export the configured state, independently of the temporary audio preview.
  const imports = useGPU ? 'mountOrb, mountWebGLOrb' : 'mountOrb'
  code.textContent = [
    "import '@caskstack/fjord-css'",
    "import { "+imports+" } from '@caskstack/fjord-orbs'",
    '',
    "const orb = mountOrb(document.getElementById('orb'), "+JSON.stringify(options,null,2)+")",
    ...(useGPU ? ['const gpu = mountWebGLOrb(orb.element)'] : []),
    '',
    '// Call dispose() when removing the orb.',
    'function dispose() {',
    ...(useGPU ? ['  gpu.destroy()'] : []),
    '  orb.destroy()',
    '}'
  ].join('\n')
  copyStatus.textContent = ''
}
appearance.onchange = diameter.onchange = updateOrb
state.onchange = () => {
  if(playback) stop('Stopped')
  updateOrb()
}
byId('reset-orb').onclick = () => {
  appearance.value = 'nebula'
  state.value = 'thinking'
  diameter.value = '206'
  stop()
  updateOrb()
}
byId('copy-orb').onclick = async () => {
  const text = code.textContent
  try {
    await navigator.clipboard.writeText(text)
    if(text===code.textContent) copyStatus.textContent = 'JavaScript copied'
  } catch {
    if(text!==code.textContent) return
    code.focus()
    window.getSelection()?.selectAllChildren(code)
    copyStatus.textContent = 'Select and copy the JavaScript below.'
  }
}
function applyTheme() {
  document.documentElement.dataset.fjordPreset = theme.value
  glass()
  updateOrb()
}
byId('palette').onclick = ()=>{dusk=!dusk;paint()}
byId('sun').oninput = paint
byId('stars').onchange = paint
theme.onchange = applyTheme
effects.onchange = glass
paint()
applyTheme()

function stop(message='') {
  if(playback) {
    playback.binding?.destroy()
    playback.context.close().catch(()=>{})
    playback = null
  }
  orb.update({state:state.value})
  play.textContent = 'Play sample'
  byId('audio-status').textContent = message
}
play.onclick = async () => {
  if(playback) return stop('Stopped')
  let context
  try {
    context = new AudioContext()
    playback = {context}
    play.textContent = 'Stop sample'
    await context.resume()
    if(playback?.context !== context) return
    const analyser = context.createAnalyser()
    const volume = context.createGain()
    volume.gain.value = .16
    analyser.connect(volume).connect(context.destination)
    playback.binding = bindOrbAudio(orb.element,analyser,{gain:3})
    orb.update({state:'listening'})
    byId('audio-status').textContent = 'Playing local audio'
    const notes = [220,330,440,494,659,494,440,330,277,330,440,220]
    notes.forEach((hz,i)=>{
      const start = context.currentTime + .03 + i*.42
      const osc = context.createOscillator()
      osc.frequency.value = hz
      const env = context.createGain()
      env.gain.setValueAtTime(0,start)
      env.gain.linearRampToValueAtTime(.45,start+.025)
      env.gain.exponentialRampToValueAtTime(.0001,start+.82)
      osc.connect(env).connect(analyser)
      if(i===notes.length-1) osc.onended = ()=>{ if(playback?.context===context) stop('Sample complete') }
      osc.start(start)
      osc.stop(start+.85)
    })
  } catch {
    if(!context || playback?.context === context) stop('Audio unavailable in this browser.')
  }
}
new MutationObserver(()=>{if(byId('preview').hidden) stop()}).observe(byId('preview'),{attributes:true,attributeFilter:['hidden']})
document.addEventListener('visibilitychange',()=>{if(document.hidden && playback) stop()})
window.addEventListener('pagehide',()=>stop())

// Agent run: plain HTML plus a few lines to append text and answer the approval.
const ask = byId('ask-box')
ask.addEventListener('click', event => {
  const answer = event.target.closest('[data-answer]')?.dataset.answer
  if (!answer) return
  ask.dataset.state = answer
  byId('ask-actions').outerHTML = '<p role="status">' + (answer === 'approved' ? 'Approved' : 'Denied') + '</p>'
  byId('run-status').dataset.state = 'done'
  byId('run-status').lastElementChild.textContent = 'Done'
  const reply = byId('reply')
  reply.removeAttribute('aria-busy')
  reply.removeAttribute('data-streaming')
  reply.append(Object.assign(document.createElement('span'), {textContent: answer === 'approved' ? ' Sent to the club.' : ' Nothing was sent.'}))
})

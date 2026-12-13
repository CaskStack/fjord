import {useRef, useState} from 'react'
import {FjordProvider, GlassButton, GlassSelect, GlassSlider, GlassSwitch, ThinkingOrb} from '@caskstack/fjord-react'
import {mountWebGLOrb} from '@caskstack/fjord-orbs'

const initial = {appearance:'nebula', state:'thinking', size:192, depth:true}
const looks = ['nebula','aurora','glacier','plasma','dots']
const states = ['idle','thinking','searching','composing','listening','speaking','working','solving','connecting','weaving','breathing','shaping','success','error']
const title = value => value[0].toUpperCase()+value.slice(1)
// A stable React 19 ref keeps the same renderer while uniforms and size change.
const enhance = node => mountWebGLOrb(node).destroy

export default function OrbDesigner({active}) {
  const [settings,set] = useState(initial)
  const [status,notify] = useState('')
  const output = useRef(null)
  const {appearance,state,size,depth} = settings
  const gpu = depth && appearance !== 'dots'
  const code = [
    "import '@caskstack/fjord-css'",
    "import { ThinkingOrb } from '@caskstack/fjord-react'",
    ...(gpu ? ["import { mountWebGLOrb } from '@caskstack/fjord-orbs'",'',
      'const enhance = node => mountWebGLOrb(node).destroy'] : []),
    '',
    'export default function Activity() {',
    '  return <ThinkingOrb'+(gpu ? ' ref={enhance}' : ''),
    '    appearance="'+appearance+'" state="'+state+'" size={'+size+'} />',
    '}',
  ].join('\n')
  function change(next) {
    set({...settings,...next})
    notify('')
  }
  function picker(label,key,values) {
    return <label>{label}
      <GlassSelect value={settings[key]} onChange={event=>change({[key]:event.target.value})}>
        {values.map(name=><option key={name} value={name}>{title(name)}</option>)}
      </GlassSelect>
    </label>
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      notify('Copied')
    } catch {
      output.current.focus()
      window.getSelection().selectAllChildren(output.current)
      notify('Selected for copying')
    }
  }
  return <div className="orb-designer">
    <FjordProvider className="orb-studio" material="glass" background="aurora">
      <div className="orb-stage">
        <div>{active && <ThinkingOrb ref={gpu ? enhance : undefined} appearance={appearance} size={size} state={state}/>}</div>
        <strong aria-hidden="true">{title(appearance)} · {title(state)}</strong>
      </div>
      <div className="orb-settings fj-pane">
        {picker('Appearance','appearance',looks)}
        {picker('State','state',states)}
        <label>Diameter <span aria-hidden="true">{size} px</span>
          <GlassSlider min={32} max={240} step={4} value={size} aria-valuetext={size+' pixels'}
            onChange={event=>change({size:event.target.valueAsNumber})}/>
        </label>
        <label>Use WebGL <GlassSwitch disabled={appearance==='dots'} checked={gpu}
          onChange={event=>change({depth:event.target.checked})}/></label>
        <GlassButton onClick={()=>change(initial)}>Reset orb</GlassButton>
      </div>
    </FjordProvider>
    <p>WebGL adds depth where supported. Dots uses a particle canvas. <a href="https://caskstack.github.io/fjord/lab/#orb-designer">Try audio and plain JavaScript in the lab</a>.</p>
    <h2>React 19</h2>
    <div className="code-block">
      <button type="button" onClick={copy} aria-live="polite">{status || 'Copy JSX'}</button>
      <pre tabIndex={0} ref={output}><code>{code}</code></pre>
    </div>
  </div>
}

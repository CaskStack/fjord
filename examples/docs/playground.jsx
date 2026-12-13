import { useRef, useState } from 'react'
import { Button, GlassButton, GlassSwitch, TextField, ThinkingOrb } from '@caskstack/fjord-react'

const components = { GlassButton, ThinkingOrb, TextField, Button, GlassSwitch }
const presets = {
  GlassButton: {
    Save: { label: 'Save draft' },
    Review: { label: 'Review changes', type: 'submit' },
    Pending: { label: 'Saving…', disabled: true },
  },
  ThinkingOrb: {
    Research: { appearance: 'dots', state: 'searching', size: 112 },
    Voice: { appearance: 'glacier', state: 'listening', size: 128, amplitude: 0.6 },
    Focus: { appearance: 'aurora', state: 'thinking', size: 96 },
  },
  TextField: {
    Contact: { label: 'Email address', type: 'email', placeholder: 'name@example.com' },
    Search: { label: 'Find a draft', type: 'search', placeholder: 'Search by subject' },
    Validation: { label: 'Campaign name', error: 'Enter a name before saving.' },
  },
  Button: {
    Primary: { label: 'Create campaign', variant: 'primary' },
    Secondary: { label: 'Cancel', variant: 'secondary' },
    Pending: { label: 'Saving…', disabled: true },
  },
  GlassSwitch: {
    Alerts: { label: 'Draft notifications', checked: true },
    Approval: { label: 'Request approval' },
    Locked: { label: 'Require review', checked: true, disabled: true },
  },
}

const sharedStates = ['idle', 'thinking', 'searching', 'composing', 'listening', 'speaking', 'success', 'error']
const dotStates = [...sharedStates, 'working', 'solving', 'connecting', 'weaving', 'breathing', 'shaping']
const first = name => Object.keys(presets[name])[0]

// String literals in JSX expressions keep user input separate from markup.
const literal = text => '{' + JSON.stringify(text) + '}'
function snippet(name, props, mode, label) {
  const attributes = Object.entries(props).map(([key, value]) => {
    if (value === true) return ' ' + key
    if (!value && value !== 0) return ''
    return ' ' + key + '=' + literal(value)
  }).join('')
  const tag = '<' + name + attributes
  let jsx = tag + ' />'
  if (name === 'GlassSwitch') jsx = '<label>' + jsx + ' ' + literal(label) + '</label>'
  if (name === 'Button' || name === 'GlassButton') jsx = tag + '>' + literal(label) + '</' + name + '>'
  if (name === 'ThinkingOrb') jsx += ' <span aria-hidden="true">' + props.state + '</span>'
  return `import '@caskstack/fjord-css'
import { ${name} } from '@caskstack/fjord-react'

export default function Example() {
  return (
    <div data-fjord-mode="${mode}">
      ${jsx}
    </div>
  )
}`
}

function Choice({label, value, options, onChange}) {
  return <label>{label}
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </label>
}

export default function Playground() {
  const [name, select] = useState('GlassButton')
  const [preset, pick] = useState(first(name))
  const [settings, configure] = useState(presets[name][preset])
  const [mode, setMode] = useState('dark')
  const [presses, count] = useState(0)
  const [revision, reload] = useState(0)
  const [feedback, report] = useState('')
  const block = useRef(null)
  const {appearance, state, size, amplitude = 0.5, checked, type = 'button', disabled, variant = 'primary'} = settings
  const label = settings.label?.trim() || presets[name][preset].label
  const isOrb = name === 'ThinkingOrb'
  const isField = name === 'TextField'
  const isSwitch = name === 'GlassSwitch'
  const voice = state === 'listening' || state === 'speaking'
  const props = isOrb ? { appearance, state, size, amplitude: voice ? amplitude : undefined }
    : isField ? {...settings, label}
    : isSwitch ? { defaultChecked: checked, disabled }
    : { type, variant: name === 'Button' ? variant : undefined, disabled }
  const Component = components[name]
  const code = snippet(name, props, mode, label)

  function load(next, choice = first(next)) {
    select(next)
    pick(choice)
    configure(presets[next][choice])
    reload(n => n + 1)
    count(0)
    report('')
  }
  function change(values) {
    configure({...settings, ...values})
    count(0)
    report('')
  }
  function text(key, title) {
    return <label>{title}<input value={settings[key] || ''} maxLength={60}
      placeholder={presets[name][preset][key]} onChange={event => change({[key]:event.target.value})}/></label>
  }
  function toggle(key, title) {
    return <label className="fjp-check"><input type="checkbox" checked={!!settings[key]}
      onChange={event => change({[key]:event.target.checked})}/>{title}</label>
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      report('Copied')
    } catch {
      window.getSelection()?.selectAllChildren(block.current)
      report('Selected for copying')
    }
  }

  return <section className="fj-playground" aria-label="Component playground">
    <div className="fjp-bar">
      <Choice label="Component" value={name} options={Object.keys(components)} onChange={next => load(next)}/>
      <Choice label="Preset" value={preset} options={Object.keys(presets[name])} onChange={next => load(name, next)}/>
      <button type="button" onClick={() => {load(name); setMode('dark')}}>Reset</button>
    </div>
    <div className="fjp-layout">
      <div className="fjp-preview" data-fjord-mode={mode} data-glass={name.startsWith('Glass')}>
        <div className="fjp-object" key={revision}>
          {isOrb ? <><ThinkingOrb {...props}/><span aria-hidden="true">{state}</span></>
            : isField ? <TextField {...props}/>
            : isSwitch ? <label><GlassSwitch checked={!!checked} disabled={disabled}
                onChange={event => change({checked:event.target.checked})}/>{label}</label>
            : <Component {...props} onClick={() => count(n => n + 1)}>{label}</Component>}
        </div>
        <span role="status" className="fjp-presses">{presses > 0 && `Activated ${presses} ${presses === 1 ? 'time' : 'times'}`}</span>
      </div>
      <div className="fjp-props">
        <div role="group" aria-label="Preview mode">{['light','dark'].map(value =>
          <button key={value} type="button" aria-pressed={mode === value}
            onClick={() => {setMode(value); report('')}}>{value === 'light' ? 'Light' : 'Dark'}</button>)}</div>
        {isOrb ? <>
          <Choice label="Appearance" value={appearance} options={['dots','aurora','glacier','plasma']}
            onChange={next => change({appearance:next, state:next === 'dots' || sharedStates.includes(state) ? state : 'thinking'})}/>
          <Choice label="Activity" value={state} options={appearance === 'dots' ? dotStates : sharedStates}
            onChange={next => change({state:next})}/>
          <label>Diameter · {size} px<input aria-label="Diameter" type="range" min="20" max="180" step="4"
            value={size} onChange={event => change({size:event.target.valueAsNumber})}/></label>
          {voice && <label>Amplitude · {amplitude}<input aria-label="Amplitude" type="range" min="0" max="1" step=".05"
            value={amplitude} onChange={event => change({amplitude:event.target.valueAsNumber})}/></label>}
        </> : <>
          {text('label', isField ? 'Field label' : isSwitch ? 'Switch label' : 'Button label')}
          {isField && <>{text('placeholder', 'Placeholder')}{text('error', 'Error message')}</>}
          {isSwitch && toggle('checked', 'Checked')}
          {name === 'Button' && <Choice label="Variant" value={variant} options={['primary','secondary']} onChange={next => change({variant:next})}/>}
          {!isSwitch && <Choice label="Type" value={isField ? settings.type || 'text' : type}
            options={isField ? ['text','search','email','url','tel','password'] : ['button','submit','reset']}
            onChange={next => change({type:next})}/>}
          {toggle('disabled', 'Disabled')}
        </>}
      </div>
    </div>
    <div className="fjp-source">
      <div><strong>React JSX</strong><span role="status">{feedback}</span><button type="button" onClick={copy}>Copy JSX</button></div>
      <pre tabIndex={0}><code ref={block}>{code}</code></pre>
    </div>
  </section>
}

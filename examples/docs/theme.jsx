import { useEffect, useRef, useState } from 'react'
import { Button, Card, GlassBadge, TextField } from '@caskstack/fjord-react'

const palettes = {
  Fjord: {
    light: { primary: '#006751', 'on-primary': '#ffffff', surface: '#ffffff', text: '#11273c' },
    dark: { primary: '#63efc6', 'on-primary': '#062c26', surface: '#132333', text: '#edf7ff' },
  },
  Iris: {
    light: { primary: '#5f43c7', 'on-primary': '#ffffff', surface: '#fcfaff', text: '#29204b' },
    dark: { primary: '#c6b4ff', 'on-primary': '#241e41', surface: '#251f3c', text: '#f2ecff' },
  },
  'High contrast': {
    light: {
      primary:'#003955', 'on-primary':'#ffffff', surface:'#ffffff', text:'#000000',
      bg:'#ffffff', muted:'#292929', line:'#000000', border:'#000000', danger:'#850012', focus:'#5a009c',
    },
    dark: {
      primary:'#ffeb60', 'on-primary':'#000000', surface:'#000000', text:'#ffffff',
      bg:'#000000', muted:'#eeeeee', line:'#ffffff', border:'#ffffff', danger:'#ffb9b9', focus:'#7dfdff',
    },
  },
  Ember: {
    light: { primary: '#ae4022', 'on-primary': '#ffffff', surface: '#fffaf4', text: '#442018' },
    dark: { primary: '#ffad7b', 'on-primary': '#401802', surface: '#332123', text: '#fff4e7' },
  },
}
const labels = { primary: 'Primary', 'on-primary': 'Button text', surface: 'Surface', text: 'Text' }

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const c = parseInt(pair, 16) / 255
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b
}

function Ratio({ label, colors }) {
  const values = colors.map(luminance)
  const ratio = (Math.max(...values) + .05) / (Math.min(...values) + .05)
  return <span data-pass={ratio >= 4.5}>
    {label} <b>{(Math.floor(ratio * 100) / 100).toFixed(2)}:1</b> {ratio >= 4.5 ? 'Pass' : 'Low'}
  </span>
}

function ColorControl({ label, value, onChange }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const valid = /^#[0-9a-f]{6}$/i.test(draft)
  return <div className="fjd-color">
    <label>{label}
      <input type="color" value={value} onChange={event => {
        setDraft(event.target.value)
        onChange(event.target.value)
      }} />
    </label>
    <input type="text" aria-label={label + ' hex'} spellCheck={false} value={draft} maxLength={7}
      aria-invalid={!valid} title="Enter a six-digit hex color, including #"
      onChange={event => {
        const next = event.target.value
        setDraft(next)
        if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toLowerCase())
      }} onBlur={() => setDraft(value)} />
    {!valid && <small>Use #RRGGBB</small>}
  </div>
}

function CampaignPreview() {
  const [saved, save] = useState('Harvest weekend')
  const [name, edit] = useState(saved)
  const [message, announce] = useState('')
  return <Card className="fjd-card">
    <div className="fjd-scene">
      <svg viewBox="0 0 420 110" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="311" cy="67" r="42" fill="var(--fj-surface)" opacity=".85" />
        <path fill="currentColor" opacity=".36" d="M0 66L72 12l105 73 95-51 129 71 19-8v13H0Z" />
        <path fill="currentColor" opacity=".66" d="M0 59L32 48l42 22 113-45 67 63 68-27 98 40v9H0Z" />
        <path fill="currentColor" d="M0 86l81-23 118 42 97-20 124-63v88H0Z" />
      </svg>
      <GlassBadge>Draft</GlassBadge>
    </div>
    <form onSubmit={event => {
      event.preventDefault()
      save(name.trim())
      edit(name.trim())
      announce('Saved in this preview.')
    }}>
      <TextField label="Campaign name" value={name} required maxLength={60}
        onChange={event => { edit(event.target.value); announce('') }} />
      <div className="fjd-row">
        <Button type="submit" disabled={!name.trim()}>Save draft</Button>
        <Button variant="secondary" onClick={() => { edit(saved); announce('Restored the saved name.') }}>Revert</Button>
      </div>
      {message && <span role="status">{message}</span>}
    </form>
  </Card>
}

export default function ThemeDesigner() {
  const [palette, setPalette] = useState(palettes.Fjord)
  const [mode, setMode] = useState('light')
  const [radius, setRadius] = useState(12)
  const [space, setSpace] = useState(4)
  const [feedback, setFeedback] = useState('')
  const code = useRef(null)
  const colors = palette[mode]
  const tokens = {
    ...Object.fromEntries(Object.keys(palette.light).map(key => ['--fj-' + key,
      'light-dark(' + palette.light[key] + ', ' + palette.dark[key] + ')'])),
    '--fj-radius': radius + 'px',
    '--fj-space': space + 'px',
  }
  const contrast = !!palette.light.border
  const scope = contrast ? '[data-fjord-preset="contrast"]' : ':root, [data-fjord-mode]'
  const css = scope + ' {\n' +
    Object.entries(tokens).map(([key, value]) => '  ' + key + ': ' + value + ';').join('\n') + '\n}\n'
  function reset() {
    setPalette(palettes.Fjord)
    setMode('light')
    setRadius(12)
    setSpace(4)
    setFeedback('')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(css)
      setFeedback('Copied CSS.')
    } catch {
      window.getSelection()?.selectAllChildren(code.current)
      setFeedback('CSS selected. Use your copy command.')
    }
  }
  return <div className="fj-designer" onChangeCapture={() => setFeedback('')}>
    <div className="fjd-editor">
      <div className="fjd-fields fj-pane" data-fjord-material="frosted">
        <div className="fjd-row">
          <strong>Palette</strong>
          <button type="button" className="fjd-link" onClick={reset}>Reset theme</button>
        </div>
        <div className="fjd-set" role="group" aria-label="Palette presets">
          {Object.entries(palettes).map(([name, pair]) => <button key={name} type="button"
            aria-pressed={palette === pair} onClick={() => { setPalette(pair); setFeedback('') }}>
            <span style={{ background: pair[mode].primary }} />{name}
          </button>)}
        </div>
        <div className="fjd-set" role="group" aria-label="Edit color mode">
          {['light', 'dark'].map(key => <button type="button" key={key}
            aria-pressed={mode === key} onClick={() => setMode(key)}>{key === 'light' ? 'Light' : 'Dark'}</button>)}
        </div>
        <div className="fjd-colors">
          {Object.entries(labels).map(([key, label]) => <ColorControl label={label} key={mode + key}
            value={colors[key]} onChange={value => setPalette({ ...palette, [mode]: { ...colors, [key]: value } })} />)}
        </div>
        {[[radius, setRadius, 'Border radius', 0, 28], [space, setSpace, 'Spacing unit', 2, 8]].map(([value, update, name, min, max]) =>
          <label className="fjd-range" key={name}>{name}<span>{value} px</span>
            <input aria-label={name} type="range" min={min} max={max} value={value} aria-valuetext={value + ' pixels'}
              onChange={event => update(event.target.valueAsNumber)} />
          </label>)}
      </div>
      <div className="fjd-result">
        <div className="fj-designer-preview" data-fjord-preset={contrast ? 'contrast' : undefined} data-fjord-mode={mode} style={tokens}>
          <CampaignPreview />
        </div>
        <div className="fjd-ratios">
          <strong>Text contrast</strong> · 4.5:1 target
          <div className="fjd-row" aria-live="polite">
            <Ratio label="Card" colors={[colors.text, colors.surface]} />
            <Ratio label="Button" colors={[colors['on-primary'], colors.primary]} />
          </div>
        </div>
      </div>
    </div>
    <div className="fjd-export fj-pane" data-fjord-material="frosted">
      <div className="fjd-row">
        <strong>Theme CSS</strong>
        <a download="fjord-theme.css" href={'data:text/css;charset=utf-8,' + encodeURIComponent(css)}>Download CSS</a>
        <button type="button" onClick={copy}>Copy CSS</button>
      </div>
      <div role="status">{feedback}</div>
      <pre ref={code} tabIndex={0}>{css}</pre>
      <p>Load this after Fjord’s stylesheet. Both modes are included. {contrast
        ? <>Apply <code>data-fjord-preset="contrast"</code> to a container. Add <code>data-fjord-mode="dark"</code> to the same element for a black background.</>
        : <>Set <code>data-fjord-mode="dark"</code> or <code>"light"</code> on a container to override the system preference.</>}</p>
    </div>
  </div>
}

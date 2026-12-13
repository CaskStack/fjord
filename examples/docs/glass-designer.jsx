import { useRef, useState } from 'react'
import { GlassButton, GlassSlider, GlassSwitch } from '@caskstack/fjord-react'

const materials = {
  Default: { blur: 6, tint: 18, saturation: 155 },
  Clear: { blur: 2, tint: 12, saturation: 140 },
  Frosted: { blur: 16, tint: 52, saturation: 120 },
}
const skies = [
  ['Polar night', '#0a1339', '#304694', '#2ce0ce', '#caeffa'],
  ['Blue hour', '#190d48', '#582391', '#ff82ad', '#ffd3ba'],
  ['Afterglow', '#2b1436', '#912b52', '#ffaa56', '#ffe6ac'],
]
const alpha = n => Math.round(n * 255 / 100).toString(16).padStart(2, '0')

function Preview({ material, tokens }) {
  const [sky, setSky] = useState(0)
  const [stars, setStars] = useState(true)
  const [tide, setTide] = useState(45)
  const [name, night, dusk, glow, moon] = skies[sky]
  return <div className="fgd-scene" data-fjord-preset="dark" data-fjord-glass={material} style={{
    ...tokens, '--night':night, '--dusk':dusk, '--glow':glow, '--moon':moon,
  }}>
    {stars && <svg aria-hidden="true" viewBox="0 0 400 400" preserveAspectRatio="none">
      {Array.from({length:110}, (_, i) =>
        <circle key={i} cx={(i*123)%400} cy={(i*i*7+31*i)%300} r={i%7===0?1:.6} fill="white" opacity=".7"/>)}
    </svg>}
    <div className="fgd-moon" />
    <svg aria-hidden="true" viewBox="0 0 400 400" preserveAspectRatio="none">
      <g transform={'translate(0 '+(70 - tide*1.6)+')'}>
        {Array.from({length:12}, (_, i) =>
          <path key={i} transform={'translate(0 '+i*16+')'}
            d={i%2 ? 'M0 140 Q75 85 184 163 T400 165 V500 H0Z' : 'M0 195 C190 280 261 40 400 129 V500 H0Z'}
            fill={i%3 ? night : dusk} fillOpacity=".56" stroke={glow} strokeOpacity=".55"/>)}
      </g>
    </svg>
    <div className="fgd-sky" aria-live="polite"><small>0{sky+1} / 03</small><strong>{name}</strong></div>
    <div className="fgd-demo">
      <GlassButton onClick={()=>setSky((sky+1)%skies.length)}>Next scene <span aria-hidden="true">→</span></GlassButton>
      <label>Starlight <GlassSwitch checked={stars} onChange={e=>setStars(e.target.checked)}/></label>
      <label>Tide <GlassSlider value={tide} aria-valuetext={tide+'%'} onChange={e=>setTide(e.target.valueAsNumber)}/></label>
    </div>
  </div>
}

function Adjust({name, value, unit='%', min=0, max=100, onChange}) {
  return <label className="fgd-range">{name}<span>{value}{unit}</span>
    <input aria-label={name} type="range" min={min} max={max} value={value} aria-valuetext={value+unit}
      onChange={event=>onChange(event.target.valueAsNumber)}/>
  </label>
}

export default function GlassDesigner() {
  const [preset, setPreset] = useState('Default')
  const [changes, setChanges] = useState({})
  const [message, setMessage] = useState('')
  const code = useRef(null)
  const material = preset.toLowerCase()
  const {blur, saturation, tint, color='#08132e', rim} = {...materials[preset], ...changes}
  // Untouched blur and rim retain the renderer's adaptive blur and directional highlights.
  const tokens = {
    '--fj-glass-saturation': saturation+'%',
    ...(changes.blur !== undefined && {'--fj-glass-blur': blur+'px'}),
    ...(changes.tint !== undefined || changes.color ? {'--fj-glass-tint': color+alpha(tint)} : {}),
    ...(rim !== undefined && {'--fj-glass-rim': '#ffffff'+alpha(rim)}),
  }
  const css = '[data-fjord-glass="'+material+'"] {\n'+
    Object.entries(tokens).map(([key,value])=>'  '+key+': '+value+';').join('\n')+'\n}\n'
  function choose(name) {
    setPreset(name)
    setChanges({})
    setMessage('')
  }
  const edit = key => value => { setChanges(previous=>({...previous,[key]:value})); setMessage('') }
  async function copy() {
    try {
      await navigator.clipboard.writeText(css)
      setMessage('CSS copied.')
    } catch {
      if (code.current) window.getSelection()?.selectAllChildren(code.current)
      setMessage('CSS selected. Use your copy command.')
    }
  }
  return <section className="fgd" aria-label="Glass settings">
    <div className="fgd-editor">
      <Preview material={material} tokens={tokens}/>
      <div className="fgd-options">
        <div className="fgd-row"><strong>Material</strong>
          <button type="button" onClick={()=>choose('Default')}>Reset glass</button>
        </div>
        <div className="fgd-presets" role="group" aria-label="Glass presets">
          {Object.keys(materials).map(name=><button key={name} type="button"
            aria-pressed={name===preset} onClick={()=>choose(name)}>{name}</button>)}
        </div>
        <Adjust name="Blur" value={blur} unit="px" max={30} onChange={edit('blur')}/>
        <Adjust name="Saturation" value={saturation} max={220} onChange={edit('saturation')}/>
        <div className="fgd-tint">
          <Adjust name="Tint opacity" value={tint} onChange={edit('tint')}/>
          <input type="color" aria-label="Tint color" value={color} onChange={e=>edit('color')(e.target.value)}/>
        </div>
        <label><input type="checkbox" checked={rim!==undefined}
          onChange={e=>edit('rim')(e.target.checked?12:undefined)}/> Uniform rim</label>
        {rim!==undefined && <Adjust name="Rim opacity" max={60} value={rim} onChange={edit('rim')}/>}
      </div>
    </div>
    <p className="hint">Try the controls in the scene. Selecting a preset clears edits. Until you adjust blur, enhanced controls can use a sharper lens than the CSS preview value.</p>
    <div className="fgd-row">
      <strong>Glass CSS</strong>
      <a download="fjord-glass.css" href={'data:text/css;charset=utf-8,'+encodeURIComponent(css)}>Download CSS</a>
      <button type="button" onClick={copy}>Copy CSS</button>
    </div>
    <div role="status">{message}</div>
    <pre ref={code} tabIndex={0}>{css}</pre>
    <p className="hint">Load this CSS after Fjord and add <code>data-fjord-glass="{material}"</code> to a container of glass controls. The preset supplies the other values. Custom tint replaces the adaptive tint in both modes. Check text contrast over your own backdrop.</p>
  </section>
}

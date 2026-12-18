import { useRef, useState } from 'react'
import { FjordProvider, Button, Card, TextField, GlassButton, GlassSlider, GlassSwitch, AmbientBackground } from '@caskstack/fjord-react'

const legacy = {
  Default: { blur: 6, tint: 18, saturation: 155 },
  Clear: { blur: 2, tint: 12, saturation: 140 },
  Frosted: { blur: 16, tint: 52, saturation: 120 },
}
const materials = {
  Crystal: {blur:2, saturation:140, dark:12, light:14, highlight:10},
  Glass: {blur:6, saturation:155, dark:18, light:26, highlight:12},
  Frosted: {blur:16, saturation:120, dark:52, light:60, highlight:10},
  Elevated: {blur:24, saturation:135, dark:76, light:82, highlight:9},
  Solid: {},
}
const backgrounds = ['Aurora','Glacier','Midnight','Arctic','Fjord','Sunset','Brand']
const skies = [
  ['Polar night', '#0a1339', '#304694', '#2ce0ce', '#caeffa'],
  ['Blue hour', '#190d48', '#582391', '#ff82ad', '#ffd3ba'],
  ['Afterglow', '#2b1436', '#912b52', '#ffaa56', '#ffe6ac'],
]
// Ambient shaders that can paint the scene's sky with its own colors.
const shaders = [['none','Painted'],['mesh','Mesh gradient'],['grain','Film grain'],['fluted','Fluted glass']]
const alpha = n => Math.round(n * 255 / 100).toString(16).padStart(2, '0')

function Preview({ scope, tokens, classic, grid, shader }) {
  const [sky, setSky] = useState(0)
  const [stars, setStars] = useState(true)
  const [tide, setTide] = useState(45)
  const [names, setNames] = useState({})
  const [draft, setDraft] = useState('')
  const [name, night, dusk, glow, moon] = skies[sky]
  function rename(event) {
    event.preventDefault()
    if (draft.trim()) {
      setNames({...names, [sky]:draft.trim()})
      setDraft('')
    }
  }
  return <FjordProvider className="fgd-preview" {...scope} style={tokens}>
    <div className="fgd-scene" style={{ '--night':night, '--dusk':dusk, '--glow':glow, '--moon':moon}}>
      {shader !== 'none' && <AmbientBackground shader={shader}
        colors={scope['data-fjord-mode'] === 'light' ? ['#e4fbff', moon, '#ffffff', glow] : [night, dusk, glow, moon]}/>}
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
      {grid && <div className="fgd-grid" aria-hidden="true"/>}
      <div className="fgd-sky" aria-live="polite"><small>0{sky+1} / 03</small><strong>{names[sky] || name}</strong></div>
      <div className="fgd-demo">
        <div role="group" aria-label="Scene navigation" data-fjord-fusion="">
          <GlassButton aria-label="Previous scene" onClick={()=>{setSky((sky+skies.length-1)%skies.length); setDraft('')}}><span aria-hidden="true">←</span></GlassButton>
          <GlassButton onClick={()=>{setSky((sky+1)%skies.length); setDraft('')}}>Next scene <span aria-hidden="true">→</span></GlassButton>
        </div>
        <label>Starlight <GlassSwitch checked={stars} onChange={e=>setStars(e.target.checked)}/></label>
        <label>Tide <GlassSlider value={tide} aria-valuetext={tide+'%'} onChange={e=>setTide(e.target.valueAsNumber)}/></label>
      </div>
    </div>
    {!classic && <Card className="fgd-sample">
      <form onSubmit={rename}>
        <TextField label="Scene name" placeholder={names[sky] || name} value={draft} maxLength={24}
          onChange={event=>setDraft(event.target.value)}/>
        <Button type="submit" disabled={!draft.trim()}>Rename</Button>
      </form>
    </Card>}
  </FjordProvider>
}

function Adjust({name, value, ratio=false, unit='%', min=0, max=100, onChange}) {
  const display = ratio ? (value/100).toFixed(2) : value+unit
  return <label className="fgd-range">{name}<span>{display}</span>
    <input aria-label={name} type="range" min={min} max={max} value={value} aria-valuetext={display}
      onChange={event=>onChange(event.target.valueAsNumber)}/>
  </label>
}

export default function GlassDesigner() {
  const [preset, setPreset] = useState('Glass')
  const [mode, setMode] = useState('dark')
  const [classic, setClassic] = useState(false)
  const [background, setBackground] = useState('aurora')
  const [brand, setBrand] = useState('#007768')
  const [grid, setGrid] = useState(false)
  const [shader, setShader] = useState('none')
  const [changes, setChanges] = useState({})
  const [message, setMessage] = useState('')
  const code = useRef(null)
  const material = preset.toLowerCase()
  const choices = classic ? legacy : materials
  const defaults = choices[preset]
  const {blur, saturation, tint=defaults[mode], color=mode==='dark'?'#08132e':'#ffffff',
    rim, highlight, radius, motion='liquid'} = {...defaults, ...changes}
  const solid = preset === 'Solid'
  const scope = classic ? {'data-fjord-glass':material, 'data-fjord-mode':mode} : {
    'data-fjord-material':material, 'data-fjord-mode':mode,
    'data-fjord-background':background, 'data-fjord-motion':motion,
  }
  const tokens = {
    ...(!classic && background==='brand' && {'--fj-brand':brand}),
    ...(changes.saturation !== undefined && {'--fj-glass-saturation':saturation+'%'}),
    ...(changes.blur !== undefined && {'--fj-glass-blur':blur+'px'}),
    ...(changes.tint !== undefined || changes.color ? {'--fj-glass-tint':color+alpha(tint)} : {}),
    ...(rim !== undefined && {'--fj-glass-rim':'#ffffff'+alpha(rim)}),
    ...(changes.highlight !== undefined && {'--fj-glass-highlight':highlight/100}),
    ...(changes.elasticity !== undefined && {'--fj-glass-elasticity':changes.elasticity/100}),
    ...(changes.elevation !== undefined && {'--fj-glass-elevation':changes.elevation/100}),
    ...(changes.index !== undefined && {'--fj-glass-ior':changes.index/100}),
    ...(changes.bevel !== undefined && {'--fj-glass-bevel':changes.bevel/100}),
    ...(changes.depth !== undefined && {'--fj-glass-depth':changes.depth/100}),
    ...(changes.dispersion !== undefined && {'--fj-glass-dispersion':changes.dispersion/100}),
    ...(radius !== undefined && {'--fj-glass-radius':radius+'px'}),
  }
  const attributes = Object.entries(scope).map(([key,value])=>key+'="'+value+'"')
  const selector = attributes.map(attr=>'['+attr+']').join('')
  const rules = Object.entries(tokens).map(([key,value])=>'  '+key+': '+value+';').join('\n')
  const css = '/* <section '+attributes.join(' ')+'> */\n'+
    selector+' {\n'+(rules || '  /* Fjord supplies this preset. Add custom properties here. */')+'\n}\n'
  function choose(name) {
    setPreset(name)
    setChanges({})
    setMessage('')
  }
  const edit = key => value => { setChanges(previous=>({...previous,[key]:value})); setMessage('') }
  async function copy() {
    const text = css
    try {
      await navigator.clipboard.writeText(text)
      if (code.current?.textContent === text) setMessage('CSS copied.')
    } catch {
      if (code.current) window.getSelection()?.selectAllChildren(code.current)
      setMessage('CSS selected. Use your copy command.')
    }
  }
  return <section className="fgd" aria-label="Glass settings">
    <div className="fgd-top">
      <div className="fgd-presets" role="group" aria-label="Glass presets">
        {Object.keys(choices).map(name=><button key={name} type="button"
          aria-pressed={name===preset} onClick={()=>choose(name)}>{name}</button>)}
      </div>
      <button type="button" onClick={()=>{choose(classic?'Default':'Glass'); setMode('dark'); setBackground('aurora'); setBrand('#007768'); setGrid(false); setShader('none')}}>Reset glass</button>
    </div>
    <div className="fgd-editor">
      <Preview scope={scope} tokens={tokens} classic={classic} grid={grid} shader={shader}/>
      <div className="fgd-options fj-pane" data-fjord-material="frosted" onChange={()=>setMessage('')}>
        <label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Show refraction grid</label>
        <div className="fgd-selects">
          <label>Preview mode
            <select value={mode} onChange={e=>setMode(e.target.value)}>
              <option value="dark">Dark</option><option value="light">Light</option>
            </select>
          </label>
          {!classic && <label>Background
            <select value={background} onChange={e=>setBackground(e.target.value)}>
              {backgrounds.map(name=><option key={name} value={name.toLowerCase()}>{name}</option>)}
            </select>
          </label>}
          <label>Sky shader
            <select value={shader} onChange={e=>setShader(e.target.value)}>
              {shaders.map(([value,name])=><option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        </div>
        {!classic && background==='brand' && <label className="fgd-row">Brand color
          <input type="color" value={brand} onChange={e=>setBrand(e.target.value)}/>{brand}
        </label>}
        {solid ? <p>Solid surfaces keep a fully opaque fill without blur or reflected light.</p> : <>
          <Adjust name="Blur" value={blur} unit="px" max={30} onChange={edit('blur')}/>
          <Adjust name="Saturation" value={saturation} max={220} onChange={edit('saturation')}/>
          <div className="fgd-tint">
            <Adjust name="Tint opacity" value={tint} onChange={edit('tint')}/>
            <input type="color" aria-label="Tint color" value={color} onChange={e=>edit('color')(e.target.value)}/>
          </div>
          {!classic && <Adjust name="Highlight" value={highlight} onChange={edit('highlight')}/>}
          {!classic && <>
            <Adjust name="Elasticity" value={changes.elasticity ?? 78} onChange={edit('elasticity')}/>
            <Adjust name="Shadow height" value={changes.elevation ?? ({Crystal:76,Glass:100,Frosted:90,Elevated:155})[preset]} max={200} onChange={edit('elevation')}/>
            <Adjust name="Refractive index" ratio min={100} max={175} value={changes.index ?? 149} onChange={edit('index')}/>
            <Adjust name="Edge width" min={8} max={45} value={changes.bevel ?? 32} onChange={edit('bevel')}/>
            <Adjust name="Lens depth" value={changes.depth ?? 50} onChange={edit('depth')}/>
            <Adjust name="Dispersion" value={changes.dispersion ?? 0} onChange={edit('dispersion')}/>
            <small>Edge width controls how far the bend reaches inward. Lens depth controls how far the background shifts. At an index of 1.00, light passes straight through.</small>
          </>}
          <label><input type="checkbox" checked={rim!==undefined}
            onChange={e=>edit('rim')(e.target.checked?12:undefined)}/> Uniform rim</label>
          {rim!==undefined && <Adjust name="Rim opacity" max={60} value={rim} onChange={edit('rim')}/>}
        </>}
        {!classic && <>
          {!solid && <label><input type="checkbox" checked={radius!==undefined}
            onChange={e=>edit('radius')(e.target.checked?16:undefined)}/> Uniform radius</label>}
          {radius!==undefined && <Adjust name="Corner radius" max={40} unit="px" value={radius} onChange={edit('radius')}/>}
          <label className="fgd-row">Motion
            <select value={motion} onChange={e=>edit('motion')(e.target.value)}>
              <option value="liquid">Liquid</option><option value="spring">Spring</option>
              <option value="soft">Soft</option><option value="reduced">Reduced</option><option value="none">None</option>
            </select>
          </label>
        </>}
        <label className="fgd-classic"><input type="checkbox" checked={classic}
          onChange={e=>{setClassic(e.target.checked); choose(e.target.checked?'Default':'Glass')}}/> Legacy glass presets</label>
      </div>
    </div>
    <p className="hint">Liquid is the default. Choose Reduced for short color fades or None for instant changes. Hold Next scene and pull toward the left arrow to join the glass. Pull away to separate it. Try the other controls{!classic && ' and rename the scene using a standard card, text field and button'}. Sky shader paints the scene with AmbientBackground in the current scene colors. It holds a still frame under reduced motion, Motion set to Reduced or None and the Solid preset. Selecting a preset clears edits. Enhanced controls may use a sharper lens until you adjust blur.</p>
    <div className="fgd-row">
      <strong>Glass CSS</strong>
      <a download="fjord-glass.css" href={'data:text/css;charset=utf-8,'+encodeURIComponent(css)}>Download CSS</a>
      <button type="button" onClick={copy}>Copy CSS</button>
    </div>
    <div role="status">{message}</div>
    <pre ref={code} tabIndex={0}>{css}</pre>
    <p className="hint">Apply the attributes from the opening comment to a container, then load any overrides after Fjord. Check text contrast over your own backdrop.</p>
  </section>
}

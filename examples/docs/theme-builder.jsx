import {useEffect, useState} from 'react'
import {createTheme, parseTheme, themeCSS, themeAttributes, themeVariables, contrastRatio} from '@caskstack/fjord-workspace/theme'

function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], {type}))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

const grid = {display:'grid',gap:'1rem',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,19rem),1fr))'}
const row = {display:'flex',alignItems:'center',gap:'.65rem',flexWrap:'wrap'}
const labels = {bg:'Background', surface:'Surface', text:'Text', muted:'Muted', line:'Line', border:'Border', primary:'Primary', 'on-primary':'Button text', danger:'Danger', focus:'Focus'}

function ScopeName({name, change}) {
  const [draft,setDraft] = useState(name)
  useEffect(()=>setDraft(name),[name])
  const valid = /^[a-z][a-z0-9-]{0,39}$/.test(draft)
  return <label>Theme name
    <input className="fj-input" value={draft} maxLength={40} aria-invalid={!valid}
      onChange={e=>{
        const next=e.target.value
        setDraft(next)
        if (/^[a-z][a-z0-9-]{0,39}$/.test(next)) change(next)
      }} onBlur={()=>setDraft(name)}/>
    {!valid && <small role="alert">Start with a lowercase letter. Use lowercase letters, numbers and hyphens.</small>}
  </label>
}

function Picker({label, value, options, change, disabled}) {
  return <label style={{flex:'1 1 7rem'}}>{label}
    <select disabled={disabled} className="fj-input" value={value} onChange={e=>change(e.target.value)}>
      {options.map(option=><option key={option}>{option}</option>)}
    </select>
  </label>
}

export default function ThemeBuilder() {
  const [themes,setThemes] = useState(()=>Object.fromEntries(['light','dark','contrast'].map(p=>[p,createTheme(p)])))
  const [mode,setMode] = useState('light')
  const [source,setSource] = useState('')
  const [notice,setNotice] = useState('')
  const theme = themes[mode]
  const update = patch=>{setThemes({...themes,[mode]:{...theme,...patch}}); setNotice('')}
  const attrs = themeAttributes(theme)
  const css = themeCSS(theme)
  const json = JSON.stringify(theme,null,2)
  const c = theme.colors
  const markup = '<section '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'></section>'
  const [saved,setSaved] = useState(false)
  function apply() {
    try {
      const next = parseTheme(source)
      setThemes({...themes,[next.preset]:next})
      setMode(next.preset)
      setNotice('Imported '+next.name+' · '+next.preset)
    } catch {
      setNotice('Import failed. Paste a complete JSON or CSS export from this builder.')
    }
  }
  return <section aria-label="Token builder" className="fj-designer">
    <p>Keep separate settings for each preset. Export one preset at a time and pair its CSS with the section below.</p>
    <div style={grid}>
      <div style={{minWidth:0}}>
        <ScopeName key={mode} name={theme.name} change={name=>update({name})}/>
        <div style={row}>
          <Picker label="Preset" value={mode} change={setMode} options={Object.keys(themes)}/>
          <Picker label="Material" disabled={mode==='contrast'} value={theme.material} change={material=>update({material,blur:{crystal:2,glass:6,frosted:16,elevated:24,solid:0}[material]})} options={['crystal','glass','frosted','elevated','solid']}/>
          <Picker label="Motion" value={theme.motion} change={motion=>update({motion})} options={['liquid','soft','spring','reduced','none']}/>
        </div>
        <h2>Palette</h2>
        <div style={{...grid,gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,9rem),1fr))',gap:'.5rem'}}>
          {Object.entries(labels).map(([key,label])=><label key={key} style={row}>
            <input type="color" aria-label={label} value={c[key]} style={{width:36,height:36,cursor:'pointer'}}
              onChange={e=>update({colors:{...c,[key]:e.target.value}})}/>
            {label}
          </label>)}
        </div>
        <h2>Dimensions</h2>
        {[['radius','Radius',0,32],['space','Spacing',2,8],['blur','Glass blur',0,32]].map(([key,label,min,max])=>
          <label style={row} key={key}>{label}
            <input aria-label={label} style={{flex:1,minWidth:'3rem',height:32}} type="range" min={min} max={max} value={theme[key]}
              disabled={key==='blur'&&theme.material==='solid'} onChange={e=>update({[key]:e.target.valueAsNumber})}/>
            {theme[key]} px
          </label>)}
        <button type="button" className="fj-button" data-variant="secondary" onClick={()=>update(createTheme(mode))}>Reset preset</button>
      </div>
      <div style={{minWidth:0}}>
        <div {...attrs} style={{...themeVariables(theme),borderRadius:'1rem',padding:'1rem',backgroundImage:theme.material==='solid'?'none':'radial-gradient(at top right,color-mix(in srgb,var(--fj-primary) 28%,transparent),transparent 70%)'}}>
          <section className="fj-card" aria-label="Token preview">
            <strong style={{fontSize:'1.25rem'}}>Summer release</strong>
            <div style={{color:'var(--fj-muted)',marginBlock:'1rem'}}>Edit a campaign title and try the controls.</div>
            <label>Campaign title<input className="fj-input" defaultValue="Cellar notes" onChange={()=>setSaved(false)}/></label>
            <button type="button" style={{marginTop:'1rem'}} className="fj-button" onClick={()=>setSaved(true)}>{saved?'Saved':'Save draft'}</button>
          </section>
        </div>
        <h2>Contrast</h2>
        {[['Text','text','surface',4.5],['Muted','muted','surface',4.5],['Button','on-primary','primary',4.5],['Focus','focus','surface',3]].map(([label,a,b,target])=>{
          const ratio = contrastRatio(c[a],c[b])
          return <div key={label}>{label} · {(Math.floor(ratio*100)/100).toFixed(2)}:1 · {ratio>=target?'Pass':'Low contrast'}</div>
        })}
        <p>These ratios compare opaque colors. Test glass over each background and check keyboard focus in the final design.</p>
      </div>
    </div>
    <h2>Export {mode} preset</h2>
    <div style={row}>
      <button type="button" className="fj-button" onClick={()=>download(theme.name+'-'+mode+'.css',css,'text/css')}>Download CSS</button>
      <button type="button" className="fj-button" data-variant="secondary" onClick={()=>download(theme.name+'-'+mode+'.json',json,'application/json')}>Download JSON</button>
    </div>
    <p>Load Fjord CSS first. Add these attributes to the container and include the exported rules in your stylesheet.</p>
    <div className="code-block"><pre style={{padding:'1rem'}}>{markup+'\n\n'+css}</pre></div>
    <h2>Import tokens</h2>
    <label>Paste theme JSON or CSS<textarea className="fj-input" rows={5} style={{height:'auto'}} value={source} onChange={e=>setSource(e.target.value)}/></label>
    <button type="button" className="fj-button" onClick={apply}>Apply theme</button>
    <p role="status">{notice}</p>
  </section>
}

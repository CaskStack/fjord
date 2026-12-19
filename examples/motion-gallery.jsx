import {useEffect, useId, useRef, useState} from 'react'
import {ReportCard, ReportDetail, ReportPeriod, SaveReport} from './report-motion.jsx'
import {copyText} from './docs/agent-prompt.js'

const scenes = [
  ['Inspect','Card to detail','Hover or focus the card to reveal Inspect. Tap or press Enter to load the breakdown with a skeleton and staggered rows. Back or Escape restores focus.','ReportCard','ReportDetail'],
  ['Compare','Rolling totals','Switch weeks by tapping a label or using arrow keys. The total rolls to its new value and the arrow shows the direction of change.','ReportPeriod','ReportCard','ReportDetail'],
  ['Navigate','Active indicator','Tap a period or use the arrow keys. The indicator follows the selected radio. The underline stays visible with motion off.','ReportPeriod'],
  ['Confirm','Save feedback','Tap Save report or press Enter. A single preview save moves from loading to confirmation. No data is written here.','SaveReport'],
  ['Recover','Failure and retry','The first preview save fails. Tap Retry save or press Enter to recover. These examples simulate storage.','SaveReport'],
]
const modes = [['Default','liquid'],['Reduced','reduced'],['Off','none']]
const weeks = ['Last week','This week']
const rows = [['Winter release',425],['Harvest weekend',390],['Welcome series',219]]
const sources = REPORT_JSX.split('export function ')

function Preview({scene, replay}) {
  const [open,setOpen] = useState(false)
  const [week,setWeek] = useState(weeks[0])
  const host = useRef(null)
  const manual = useRef(false)
  const attempts = useRef(0)
  const id = useId()
  const inspect = scene === 'Inspect'
  const compare = scene === 'Compare'
  const save = scene === 'Confirm' || scene === 'Recover'
  useEffect(() => {
    if (!replay) return
    // Start on a fresh frame so the first value paints before the transition.
    const timer = setTimeout(() => {
      if (manual.current) return
      if (inspect) setOpen(true)
      else if (save) host.current.querySelector('button').click()
      else setWeek(weeks[1])
    }, 150)
    return () => clearTimeout(timer)
  }, [replay])
  const current = week === weeks[1]
  return <div className="mg-demo" ref={host} onPointerDownCapture={()=>{manual.current=true}} onKeyDownCapture={()=>{manual.current=true}}>
    {!inspect && !save && <ReportPeriod options={weeks} value={week} onChange={setWeek}/>}
    {(inspect || compare) && <>
      <ReportCard label="Clicks" value={inspect || current ? 1034 : 836} previous={inspect || current ? 836 : 970}
        controls={id} selected={open} onInspect={()=>{manual.current=true; setOpen(!open)}}/>
      <div id={id}>{open && <ReportDetail label="Clicks" rows={inspect || current ? rows :
        [['Winter release',331],['Harvest weekend',290],['Welcome series',215]]}
        focusOnOpen={manual.current} onBack={()=>{
          setOpen(false)
          host.current.querySelector('.rm-card button').focus()
        }}/>}</div>
    </>}
    {save && <SaveReport preview save={()=>{
      if (scene === 'Recover' && attempts.current++ === 0) throw new Error('Simulated failure')
    }}/>}
  </div>
}

function Source({name, text}) {
  const [status,setStatus] = useState('')
  return <details>
    <summary>{name}</summary>
    <button type="button" className="rm-button" onClick={async()=>setStatus(await copyText(text))}>Copy {name}</button>
    <span role="status">{status}</span>
    <pre tabIndex={0}><code>{text}</code></pre>
  </details>
}

export default function MotionGallery() {
  const [query,setQuery] = useState('')
  const [choice,choose] = useState(scenes[0])
  const [duration,setDuration] = useState(200)
  const [replay,play] = useState(0)
  const results = scenes.filter(scene=>scene.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const selected = results.includes(choice) ? choice : results[0]
  const [action,title,hint,...names] = selected || []
  const jsx = "import '@caskstack/fjord-css'\nimport './report-motion.css'\n"+sources[0]+sources.slice(1)
    .filter(part=>names.includes(part.split('(')[0])).map(part=>'export function '+part).join('')
  function visit() {
    const tab = [...document.querySelectorAll('#catalog [role=tab]')].find(t=>t.textContent==='Analytics')
    tab.click()
    tab.focus({preventScroll:true})
    document.getElementById('catalog').scrollIntoView({block:'start'})
  }
  return <>
    <div className="rm-row">
      <p>Compare the same interaction in three motion settings. Your system preference takes priority.</p>
      <button type="button" className="rm-button" onClick={visit}>Try in Analytics ↑</button>
    </div>
    <div className="mg-lab">
      <div className="mg-filters">
        <input className="fj-input" type="search" placeholder="Search motion…" aria-label="Search motion" value={query}
          onChange={event=>{setQuery(event.target.value); play(0)}}/>
        <div role="group" aria-label="Interaction">
          {results.map(scene=><button type="button" key={scene[0]} aria-pressed={selected===scene}
            onClick={()=>{choose(scene);play(0)}}>{scene[0]}</button>)}
        </div>
      </div>
      {!selected ? <p role="status">No matching interactions. <button type="button" className="rm-button" onClick={()=>setQuery('')}>Clear search</button></p> :
        <div key={action}>
          <div className="mg-controls">
            <div><h3>{title}</h3><p>{hint}</p></div>
            <label>Duration · {duration} ms
              <input type="range" min="100" max="280" step="20" value={duration}
                aria-label="Duration" aria-valuetext={duration+' milliseconds'} onChange={e=>setDuration(+e.target.value)}/>
            </label>
            <button type="button" className="fj-button" data-variant="primary" onClick={()=>play(n=>n+1)}>↻ Replay</button>
          </div>
          <div className="mg-grid">
            {modes.map(([name,mode],i)=><div key={mode} data-fjord-motion={mode} role="group" aria-label={name}
              style={{'--fj-motion-time':duration+'ms'}}>
              <div className="mg-caption"><b>{name}</b><span aria-hidden="true">{['01','02','03'][i]}</span></div>
              <Preview key={replay} scene={action} replay={replay}/>
            </div>)}
          </div>
          <p className="mg-note">Reduced and Off show state changes immediately. Loading and save times stay the same.</p>
          <div className="mg-code">
            <p>Use React 19 with Fjord React and CSS. Save the styles as <code>report-motion.css</code>.</p>
            <Source name="React source" text={jsx}/>
            <Source name="CSS" text={REPORT_CSS}/>
          </div>
        </div>}
    </div>
  </>
}

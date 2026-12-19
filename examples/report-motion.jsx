import {useEffect, useId, useRef, useState} from 'react'
import {MetricCard, RollingNumber} from '@caskstack/fjord-react'

export function ReportCard({label, value, previous, percent = false, selected, onInspect, controls}) {
  const delta = value - previous
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'
  return <div className="rm-card" data-selected={selected}>
    <MetricCard label={label} value={<>
      <RollingNumber value={value} locales="en-US" format={{maximumFractionDigits:1}}/>{percent && '%'}
    </>}/>
    <div className="rm-delta" data-direction={direction}>
      <b>{delta > 0 ? '↑' : delta < 0 ? '↓' : '–'} {Math.abs(delta).toLocaleString('en-US',{maximumFractionDigits:1})}{percent && ' pp'}</b>
      <span>vs prior week</span>
    </div>
    <button type="button" aria-label={'Inspect '+label} aria-expanded={selected} aria-controls={controls}
      onClick={onInspect}><span>Inspect</span> <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
        <path d="M5 15 15 5M5 5h10v10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
      </svg></button>
  </div>
}

export function ReportDetail({label, rows, onBack, focusOnOpen = true}) {
  const back = useRef(null)
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    if (focusOnOpen) back.current.focus()
    // Simulate a short data request. Closing the panel cancels the preview.
    const timer = setTimeout(() => setBusy(false), 480)
    return () => clearTimeout(timer)
  }, [])
  return <div className="rm-detail" onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); onBack() }
  }}>
    <div className="rm-row"><strong>{label} by campaign</strong>
      <button type="button" className="rm-button" ref={back} onClick={onBack}>Back</button>
    </div>
    <div className="fj-skeleton-morph" aria-busy={busy}>
      <span className="fj-skeleton" aria-hidden="true"/>
      <ul aria-label={label}>{rows.map(([name, count], i) =>
        <li key={name} style={{'--order':i}}><span>{name}</span><b>{count}</b></li>)}</ul>
    </div>
    <span className="fj-micro-sr" role="status">{busy ? 'Loading breakdown' : 'Breakdown ready'}</span>
  </div>
}

export function ReportPeriod({options, value, onChange}) {
  const name = useId()
  return <div className="rm-period" role="group" aria-label="Reporting period" style={{'--index':options.indexOf(value)}}>
    {options.map(option => <label key={option}>
      <input name={name} type="radio" value={option} checked={option === value} onChange={()=>onChange(option)}/>
      <span>{option}</span>
    </label>)}
  </div>
}

export function SaveReport({save, preview = false}) {
  const [state,setState] = useState('idle')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  function start() {
    if (timer.current) return
    setState('busy')
    timer.current = setTimeout(() => {
      timer.current = undefined
      try { save(); setState('saved') }
      catch { setState('failed') }
    }, 650)
  }
  return <div className="rm-save" data-state={state}>
    <button type="button" className="rm-button" aria-disabled={state === 'busy'} onClick={start}>
      {state === 'failed' ? 'Retry save' : state === 'busy' ? 'Saving…' : 'Save report'}
    </button>
    <span role="status"><span key={state}>{state === 'saved' ? (preview ? '✓ Preview saved' : '✓ Saved locally') :
      state === 'failed' ? 'Could not save. Check storage and try again.' :
      state === 'busy' ? 'Saving report…' : ''}</span></span>
  </div>
}

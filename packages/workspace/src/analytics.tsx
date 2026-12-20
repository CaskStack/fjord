import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react'
import { DashboardBuilder, MetricCard, type DashboardLayoutItem, type FjordMaterial } from '@caskstack/fjord-react'
import { Chart, chartIssue, type ChartSeries } from '@caskstack/fjord-charts'

const types = {
  total: 'Total', average: 'Average', latest: 'Latest value', area: 'Area',
  'grouped-bar': 'Grouped bars', 'stacked-bar': 'Stacked bars',
  'stacked-area': 'Stacked area', sparkline: 'Sparkline', heatmap: 'Heatmap',
  combo:'Bars and line', scatter:'Scatter', bubble:'Bubble', gauge:'Gauge',
  funnel:'Funnel', waterfall:'Waterfall', treemap:'Treemap', sankey:'Sankey', radar:'Radar',
} as const
type Kind = keyof typeof types
const metric = (kind: Kind) => kind === 'total' || kind === 'average' || kind === 'latest'

export interface AnalyticsWidget extends DashboardLayoutItem {
  title: string
  kind: Kind
  /** Name of an input series. Omit to plot all series. A metric needs one series. */
  series?: string
  patterns?: boolean
  liquid?: boolean
  glow?: boolean
  brush?: boolean
}

export interface AnalyticsDashboardProps {
  label: string
  /** Ordered, distinct category labels shared by all series. */
  labels: readonly string[]
  series: readonly ChartSeries[]
  material?: FjordMaterial
  /** Set false when the parent filters the entire report, including its grid. */
  rangeControls?: boolean
  defaultWidgets?: readonly AnalyticsWidget[]
  /** Opt into device storage with a unique key per account and report. Values are never saved. */
  storageKey?: string
  onWidgetsChange?: (widgets: readonly AnalyticsWidget[]) => void
}

function valid(input: unknown, names: Set<string>): input is AnalyticsWidget[] {
  if (!Array.isArray(input)) return false
  const ids = new Set<string>()
  const titles = new Set<string>()
  for (const item of input) {
    if (typeof item?.id !== 'string' || !item.id || ids.has(item.id) ||
        typeof item.title !== 'string' || !item.title.trim() || titles.has(item.title) ||
        typeof item.kind !== 'string' || !Object.hasOwn(types, item.kind) ||
        (item.wide !== undefined && typeof item.wide !== 'boolean') ||
        (item.hidden !== undefined && typeof item.hidden !== 'boolean') ||
        [item.liquid,item.glow,item.patterns,item.brush].some(v=>v !== undefined && typeof v !== 'boolean') ||
        ((item.series !== undefined || metric(item.kind)) && !names.has(item.series))) return false
    ids.add(item.id)
    titles.add(item.title)
  }
  return true
}

export function AnalyticsDashboard(props: AnalyticsDashboardProps) {
  const {labels, series, defaultWidgets} = props
  const names = new Set(series.map(s => s.name))
  if (!labels.length || !series.length) return <p>No data available.</p>
  if (new Set(labels).size !== labels.length || names.size !== series.length ||
      series.some(s => !s.name.trim() || s.values.length !== labels.length || !s.values.every(Number.isFinite))) {
    return <p>Use distinct labels and series names with one finite value per label.</p>
  }
  if (defaultWidgets && !valid(defaultWidgets, names)) return <p>Check widget IDs, titles, types and series names.</p>
  const defaults: readonly AnalyticsWidget[] = defaultWidgets ?? [
    {id:'total',title:'Total',kind:'total',series:series[0].name},
    {id:'trend',title:'Trend',kind:'area'},
  ]
  return <Report key={JSON.stringify([props.storageKey,[...names].sort()])} {...props} defaults={defaults}/>
}

const row = {display:'flex',flexWrap:'wrap',alignItems:'end',gap:'.65rem',marginBlock:'.75rem'} as const
const field = {display:'grid',minWidth:0,gap:'.25rem',flex:'1 1 9rem'}
const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2})

function Report({label, labels, series, defaults, rangeControls=true, material, storageKey, onWidgetsChange}:
    AnalyticsDashboardProps & {defaults: readonly AnalyticsWidget[]}) {
  const group = useId()
  const origin = useRef({})
  const [widgets, setWidgets] = useState(defaults)
  const [range, setRange] = useState<[number,number?]>([0])
  const [draft, setDraft] = useState<AnalyticsWidget | null>(null)
  const [error, setError] = useState('')
  const [status, announce] = useState('')
  const add = useRef<HTMLButtonElement>(null)
  const title = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const names = series.map(s=>s.name)
  const start = !rangeControls ? 0 : Math.min(range[0],labels.length-1)
  const end = !rangeControls ? labels.length-1 : Math.min(range[1] ?? labels.length-1,labels.length-1)
  const categories = labels.slice(start,end+1)
  const filtered = series.map(s=>({...s,values:s.values.slice(start,end+1)}))

  const host = useRef({defaults,onWidgetsChange})
  useLayoutEffect(() => { host.current = {defaults,onWidgetsChange} })
  const original = useRef<AnalyticsWidget | undefined>(undefined)
  // Keep the serialized base with the rendered list. A storage event can
  // arrive late, or a render can still be pending when the user clicks.
  const [base,setBase] = useState<string | null>(null)
  function restore(raw: string | null, synced: boolean) {
    setBase(raw)
    let next = host.current.defaults
    if (raw !== null) {
      let saved
      try { saved = JSON.parse(raw) }
      catch { announce('Could not load the saved layout.'); return }
      if (saved?.version !== 1 || !valid(saved.widgets,new Set(names))) {
        announce('The saved layout no longer matches this report.')
        return
      }
      next = saved.widgets
    }
    setWidgets(next)
    if (synced) host.current.onWidgetsChange?.(next)
  }
  // The parent remounts this report on key or series catalog changes.
  useEffect(() => {
    if (!storageKey) return
    function read(synced: boolean) {
      let raw
      try { raw = localStorage.getItem(storageKey!) }
      catch { announce('Could not load the saved layout.'); return }
      restore(raw,synced)
    }
    read(false)
    function refresh(event:Event) {
      const detail = (event as CustomEvent).detail
      if (detail?.key===storageKey && detail.origin!==origin.current) read(true)
    }
    function storage(event:StorageEvent) {
      if ((event.key===null || event.key===storageKey) && event.storageArea===localStorage) read(true)
    }
    window.addEventListener('fjord:layout',refresh)
    window.addEventListener('storage',storage)
    return ()=>{
      window.removeEventListener('fjord:layout',refresh)
      window.removeEventListener('storage',storage)
    }
  }, [storageKey])

  function save(next: readonly AnalyticsWidget[], message: string) {
    if (storageKey) {
      let raw
      try { raw = localStorage.getItem(storageKey) } catch { /* In-memory only. */ }
      if (raw !== undefined && raw !== base) {
        restore(raw,true)
        announce('Layout changed in another view. Review it and try again.')
        return
      }
      try {
        if (raw === undefined) throw new Error()
        const layout = next.map(({id,title,kind,series,wide,hidden,patterns,glow,brush,liquid})=>({id,title,kind,series,wide,hidden,patterns,glow,brush,liquid}))
        const data = JSON.stringify({version:1,widgets:layout})
        localStorage.setItem(storageKey,data)
        setBase(data)
        window.dispatchEvent(new window.CustomEvent('fjord:layout',{detail:{key:storageKey,origin:origin.current}}))
      } catch { message += ' Device storage unavailable. Changes last until reload.' }
    }
    setWidgets(next)
    announce(message)
    onWidgetsChange?.(next)
  }

  function edit(button: HTMLButtonElement, item?: AnalyticsWidget) {
    trigger.current = button
    original.current = item
    setError('')
    setDraft(item ?? {id:'',title:'',series:names[0],kind:'total'})
  }
  useEffect(() => { if (draft) title.current?.focus() }, [draft?.id])
  function close(removed = false) {
    setDraft(null)
    const target = removed ? add.current : trigger.current
    if (target?.isConnected) target.focus()
    else add.current?.focus()
  }
  function stale() {
    const before = original.current
    if (!before) return false
    const now = widgets.find(w=>w.id===before.id)
    // Position, size and visibility are independent of the editor.
    const fields = ['title','kind','series','patterns','glow','brush','liquid'] as const
    if (now && fields.every(key=>now[key]===before[key])) return false
    announce(before.title+(now?' changed':' was removed')+' in another view.')
    close(true)
    return true
  }
  function commit(item: AnalyticsWidget) {
    if (stale()) return
    const name = item.title.trim()
    if (!name || widgets.some(w => w.id !== item.id && w.title === name)) {
      setError('Enter a unique widget title.')
      title.current?.focus()
      return
    }
    const next = {...item,title:name}
    if (item.id) {
      save(widgets.map(w=>w.id === item.id ? {...w,...next,wide:w.wide,hidden:w.hidden} : w),name+' updated.')
    } else {
      const id = 'widget-'+crypto.getRandomValues(new Uint32Array(4)).join('-')
      save([...widgets,{...next,id}],name+' added.')
    }
    close()
  }

  const brushable = (kind:Kind) => categories.length >= 3 &&
    ['area','stacked-area','sparkline','grouped-bar','stacked-bar','combo'].includes(kind)
  const paintable = (kind:Kind) =>
    ['grouped-bar','stacked-bar','area','stacked-area','waterfall','funnel','combo'].includes(kind)
  function issue(kind: Kind, name?: string) {
    if (metric(kind)) return name ? undefined : 'Choose one series.'
    return chartIssue({kind,title:label,labels:categories,series:name ? filtered.filter(s=>s.name===name) : filtered})
  }
  const problem = draft && issue(draft.kind,draft.series)
  function content(item: AnalyticsWidget) {
    const selected = item.series ? filtered.filter(s=>s.name === item.series) : filtered
    const {kind} = item
    if (metric(kind)) {
      const {values,name} = selected[0]
      const amount = kind === 'latest' ? values.at(-1)! :
        values.reduce((total,n)=>total + (kind === 'average' ? n/values.length : n),0)
      return <MetricCard label={types[kind]+' · '+name} value={Number.isFinite(amount) ? format.format(amount) : 'Out of range'}/>
    }
    const reason = issue(kind,item.series)
    if (reason) return <p role="status">{types[kind]} unavailable for this selection. {reason}</p>
    const patterned = item.patterns && paintable(kind)
    return <Chart liquid={item.liquid} key={JSON.stringify([item.liquid ? null : categories,item.series])} syncGroup={group}
      finish={item.glow ? 'glow' : 'flat'} brush={item.brush && brushable(kind)}
      config={{title:item.title,kind,labels:categories,patterns:patterned,
        series:patterned ? selected.map((s,i)=>({...s,pattern:i%2 ? 'dots' : 'hatch'})) : selected}}/>
  }

  return <div data-fjord-material={material} data-fjord-analytics="">
    <style>{`
      [data-fjord-analytics] .fj-dashboard-widget:has([data-fjord-chart]) > .fj-dashboard-title { display:none }
      [data-fjord-analytics] .fj-input { min-inline-size:0; width:100%; box-sizing:border-box }
      [data-fjord-analytics] .fj-dashboard-body > .fj-button { margin-block-start:.75rem }
    `}</style>
    <div style={row} role="group" aria-label={label+' filters'}>
      {rangeControls && <>
      <label style={field}>From
        <select className="fj-input" value={start} onChange={e=>{
          const next=Number(e.target.value)
          setRange([next,next>end ? next : range[1]])
        }}>{labels.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
      </label>
      <label style={field}>Through
        <select className="fj-input" value={end} onChange={e=>{
          const next=Number(e.target.value)
          setRange([Math.min(start,next),next])
        }}>{labels.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
      </label>
      <button type="button" className="fj-button" data-variant="secondary" onClick={()=>setRange([0])}>All periods</button></>}
      <button type="button" className="fj-button" ref={add} onClick={e=>edit(e.currentTarget)}>Add widget</button>
    </div>
    {draft && <form className="fj-card" aria-label={draft.id?'Edit widget':'New widget'}
      onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close()}}}
      onSubmit={e=>{e.preventDefault();if (!problem) commit(draft)}}>
      <div style={row}>
        <label style={field}>Widget title
          <input ref={title} className="fj-input" value={draft.title} aria-invalid={!!error}
            aria-describedby={error ? group+'-error' : undefined}
            onChange={e=>{setDraft({...draft,title:e.target.value});setError('')}}/>
        </label>
        <label style={field}>Display
          <select className="fj-input" aria-describedby={group+'-choices'} value={draft.kind} onChange={e=>{
            const kind=e.target.value as Kind
            setDraft({...draft,kind,series:metric(kind) ? draft.series ?? names[0] : draft.series})
          }}>{Object.entries(types).map(([id,text])=><option key={id} value={id}
            disabled={!!issue(id as Kind,draft.series)}>{text}</option>)}</select>
        </label>
        <label style={field}>Series
          <select className="fj-input" value={draft.series ?? ''} onChange={e=>setDraft({...draft,series:e.target.value || undefined})}>
            <option value="">All series</option>
            {names.map(n=><option key={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <details id={group+'-choices'}>
        <summary>Why are some displays unavailable?</summary>
        <p>Change Series or the report selection to unlock other displays.</p>
        <ul>{Object.entries(types).map(([id,text])=>{
          const reason=issue(id as Kind,draft.series)
          return reason && <li key={id}>{text} · {reason}</li>
        })}</ul>
      </details>
      {!metric(draft.kind) && <div style={row}>
        <label><input type="checkbox" checked={!!draft.liquid}
          onChange={e=>setDraft({...draft,liquid:e.target.checked})}/> Liquid glass</label>
        <label><input type="checkbox" checked={!!draft.glow}
          onChange={e=>setDraft({...draft,glow:e.target.checked})}/> Glow</label>
        <label><input type="checkbox" disabled={!paintable(draft.kind)} checked={paintable(draft.kind) && !!draft.patterns}
          onChange={e=>setDraft({...draft,patterns:e.target.checked})}/> Patterns (bars and fills)</label>
        <label><input type="checkbox" disabled={!brushable(draft.kind)} checked={brushable(draft.kind) && !!draft.brush}
          onChange={e=>setDraft({...draft,brush:e.target.checked})}/> Zoom (area, bars, combo or sparkline with 3+ labels)</label>
      </div>}
      {problem && <p role="alert">{problem}</p>}
      {error && <p id={group+'-error'} role="alert">{error}</p>}
      <div style={row}>
        <button className="fj-button" type="submit" disabled={!!problem}>Save widget</button>
        <button className="fj-button" data-variant="secondary" type="button" onClick={()=>close()}>Cancel</button>
        {draft.id && <button className="fj-button" data-variant="secondary" type="button"
          onClick={()=>{if (stale()) return; save(widgets.filter(w=>w.id!==draft.id),'Widget removed.');close(true)}}>Remove widget</button>}
      </div>
    </form>}
    <span role="status">{status}</span>
    <DashboardBuilder label={label} layout={widgets.map(({id,hidden,wide})=>({id,hidden,wide}))}
      onLayoutChange={layout=>save(layout.map(item=>({...widgets.find(w=>w.id===item.id)!,...item})),'Layout updated.')}
      widgets={widgets.map(item=>({
        id:item.id,title:item.title,content:<>
          {content(item)}
          <button type="button" className="fj-button" data-variant="secondary"
            aria-label={'Edit '+item.title} onClick={e=>edit(e.currentTarget,item)}>Edit</button>
        </>,
      }))}/>
  </div>
}

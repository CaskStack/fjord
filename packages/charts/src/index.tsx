import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChartConfig, PlotProps } from './types.js'
import { pattern, plot } from './plots.js'
import { advanced } from './advanced.js'
import { DenseSparkline } from './dense.js'
import { night, palette, shade } from './colors.js'
import { downloadChart, type ChartFormat } from './exports.js'

export type { ChartConfig, ChartKind, ChartPattern, ChartSeries } from './types.js'
export { chartCSV, downloadChart, type ChartFormat } from './exports.js'
export { PeriodSwitcher, type ChartPeriod, type ChartPeriodStat, type PeriodSwitcherProps } from './periods.js'

export interface ChartProps {
  config: ChartConfig
  /** Link charts in the same document by matching category label. */
  syncGroup?: string
  material?: 'glass' | 'solid' | 'frosted' | 'crystal' | 'elevated'
  /** glow shades bars, deepens area fills and adds a soft halo to lines and the inspected mark. Defaults to flat. */
  finish?: 'flat' | 'glow'
  /** Glass surface, rounded bars and bounded curves for unstacked lines. */
  liquid?: boolean
  /** Adds two labelled range controls that narrow area, stacked-area, sparkline, bar and combo charts to a span of labels. */
  brush?: boolean
}

// Presentation attributes lose to CSS, so the dark partner follows the colour scheme without new markup.
const scheme = palette.map((c,i) => `[data-fjord-chart] [fill="${c}"]{fill:light-dark(${c},${night[i]})}[data-fjord-chart] [stroke="${c}"]{stroke:light-dark(${c},${night[i]})}[data-fjord-chart] [stop-color="${c}"]{stop-color:light-dark(${c},${night[i]})}`).join('\n')
const single = ['gauge','waterfall','funnel','treemap','sankey']

const switchable = ['area','sparkline','stacked-area','stacked-bar','grouped-bar','heatmap','radar']
const brushed = ['area','stacked-area','sparkline','grouped-bar','stacked-bar','combo']
const patterns = ['solid','hatch','dots'] as const
// Patterns fill bars and areas only, so lines, points and cells keep a plain swatch.
const filled = (kind: string, j: number, count: number) =>
  ['grouped-bar','stacked-bar','area','stacked-area','waterfall','funnel'].includes(kind) || (kind === 'combo' && j < count - 1)
// Above this many labels a brushed plot draws only its span instead of easing between spans.
const morphable = 1000

/** Script-driven motion follows the same switches as the CSS gate. */
function moving(node: Element | null) {
  const view = node?.ownerDocument.defaultView
  if (!node || !view?.matchMedia || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return !node.closest('[data-fjord-motion=none],[data-fjord-motion=reduced]')
}
const draw = (p: PlotProps) => advanced(p) ?? plot(p)
const kinds = new Set([...single,...switchable,'combo','scatter','bubble'])

export function chartIssue({ kind, labels, series }: ChartConfig) {
  if (!kinds.has(kind)) return 'Unsupported chart type.'
  if (![labels, series].every(Array.isArray)) return 'Supply labels and series.'
  if (labels.some(label => typeof label !== 'string' || !label.trim())) return 'Supply a label for every point.'
  if (series.some(s => !s || typeof s.name !== 'string' || !s.name.trim() || !Array.isArray(s.values)))
    return 'Supply a name and values for each series.'
  if (!labels.length || !series.length) return 'No data available.'
  if (series.some(s => s.values.length !== labels.length || !s.values.every(Number.isFinite)))
    return 'Supply one finite number per label for every series.'
  if (new Set(series.map(s => s.name)).size !== series.length) return 'Use a distinct name for each series.'
  if (single.includes(kind) && series.length !== 1) return 'Supply a single series.'
  if (kind === 'combo' && series.length < 2) return 'Supply bars and a final line series.'
  if (kind === 'scatter' && series.length !== 2) return 'Supply X and Y series.'
  if (kind === 'bubble' && (series.length !== 3 || series[2].values.some(n => n < 0)))
    return 'Supply X, Y and nonnegative bubble sizes.'
  const values = series[0].values
  if (kind === 'gauge' && (values.length !== 1 || values[0] < 0 || values[0] > 100))
    return 'Supply one percentage from 0 to 100.'
  if (['funnel','treemap','sankey'].includes(kind) && (values.some(n => n < 0) || !values.some(n => n > 0)))
    return 'Supply nonnegative weights with a positive total.'
  if (kind === 'radar' && labels.length < 3) return 'Supply at least three labels, one for each axis.'
  if (kind === 'radar' && (series.some(s => s.values.some(n => n < 0)) || !series.some(s => s.values.some(n => n > 0))))
    return 'Supply nonnegative values with at least one above zero.'
  if (kind === 'sankey' && labels.some(l => l.split('→').length !== 2 || l.split('→').some(s => !s.trim())))
    return 'Label each flow as Source → Destination.'
}

// The shared Fjord tokens apply when the stylesheet is loaded. The token tops
// out at 280ms, so an entry of four fifths of it plus a stagger of at most
// 64ms ends within 300ms.
const time = 'var(--fj-motion-time,.2s)'
const entry = 'calc(var(--fj-motion-time,.2s)*.8)'
const ease = 'var(--fj-motion-ease,cubic-bezier(.23,1,.32,1))'
// The glow finish gives way to flat series colors where contrast comes first.
const plain = (scope: string) => `${scope}[data-fjord-chart] svg *{filter:none}${scope}[data-fjord-chart] .fj-chart-core{display:none}
${scope}[data-fjord-finish] .fj-chart-g{fill:inherit}${scope}[data-fjord-liquid] rect.fj-chart-g{stroke:none}${scope}[data-fjord-finish] path.fj-chart-g{fill-opacity:.3}`

const style = `
@media(forced-colors:none) and (prefers-contrast:no-preference){
[data-fjord-liquid=true]:not([data-fjord-preset=contrast] *){
  background:linear-gradient(148deg,#ffffff24,transparent 32%,#5bcaff10 72%,#acfff51c),color-mix(in srgb,var(--fj-surface,Canvas) 63%,transparent);
  border:1px solid color-mix(in srgb,currentColor 18%,transparent);
  box-shadow:inset 0 1px 1px #ffffff50,inset 0 -1px 1px #96eeff30,0 12px 34px #00142b14;
  backdrop-filter:blur(18px) saturate(1.35);border-radius:1.35rem
}
[data-fjord-liquid=true] .fj-chart-stage{background:radial-gradient(ellipse at 50% 100%,#5bcaff1a,transparent 75%)}
}
@media(forced-colors:none){
${scheme}
}
/* The lit core shows on dark surfaces only, where it reads as light behind the glass; light surfaces keep the full colour for contrast. */
[data-fjord-chart] .fj-chart-core{stroke:light-dark(transparent,color-mix(in srgb,var(--fj-core,#fff) 45%,#fff));pointer-events:none}
[data-fjord-chart]{margin:0;min-width:0;box-sizing:border-box;padding:1rem;overflow-wrap:anywhere}
[data-fjord-chart] figcaption{font-weight:650}
[data-fjord-chart] .fj-chart-row{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin-block:.5rem;min-height:32px}
[data-fjord-chart] button,[data-fjord-chart] summary{font:inherit;color:inherit;cursor:pointer;min-height:32px}
[data-fjord-chart] button{background:transparent;border:1px solid color-mix(in srgb,currentColor 32%,transparent);border-radius:1rem;padding:.25rem .65rem;max-width:100%;font-size:.875rem}
[data-fjord-chart] button:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
[data-fjord-chart] button[aria-pressed=false]{text-decoration:line-through}
[data-fjord-chart] :focus-visible{outline:2px solid currentColor;outline-offset:3px}
[data-fjord-chart] .fj-chart-readout{font-variant-numeric:tabular-nums;padding:.4rem .65rem;border-radius:.8rem;background:color-mix(in srgb,currentColor 7%,transparent)}
[data-fjord-chart] table{width:100%;font-variant-numeric:tabular-nums}
[data-fjord-chart] :is(th,td){padding:.25rem;text-align:right;white-space:nowrap}
[data-fjord-chart] input[type=range]{accent-color:var(--fj-accent,#087dba);cursor:pointer}
@media(forced-colors:none){
[data-fjord-chart] input[type=range]{appearance:none;background:transparent}
[data-fjord-chart] input::-webkit-slider-runnable-track{background:color-mix(in srgb,currentColor 22%,transparent);height:4px;border-radius:2px}
[data-fjord-chart] input::-webkit-slider-thumb{appearance:none;width:16px;height:16px;margin-top:-6px;border:2px solid Canvas;background:currentColor;border-radius:50%;box-shadow:0 1px 4px #0003}
}
[data-fjord-chart] .fj-chart-readout{backdrop-filter:blur(var(--fj-material-blur,0px));font-size:.9rem}
[data-fjord-chart] button:active{transform:scale(.97)}
[data-fjord-chart] label{display:flex;flex:1 1 9rem;align-items:center;gap:.4rem;min-width:0;font-size:.875rem;white-space:nowrap}
[data-fjord-chart] label input{flex:1;min-width:3rem}
[data-fjord-chart] label span{overflow:hidden;text-overflow:ellipsis}
@keyframes fj-chart-in{from{opacity:.45;transform:translateY(3px)}}
@keyframes fj-chart-draw{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
@keyframes fj-chart-fade{from{opacity:0}}
@keyframes fj-chart-grow{from{transform:scaleY(.04)}}
@keyframes fj-chart-wide{from{transform:scaleX(.04)}}
@keyframes fj-chart-sweep{from{stroke-dasharray:0 100}}
@media(prefers-reduced-motion:no-preference){@scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]){
[data-fjord-chart] svg *{transition:${time} ${ease};transition-property:opacity,fill-opacity,stroke-width,stroke-dasharray,transform,x,y,width,height,cx,cy,r,d}
[data-fjord-liquid=true] .fj-chart-stage svg :is(path,circle,rect,line){
  transition-duration:calc(1.4 * ${time});transition-timing-function:cubic-bezier(.22,.75,.25,1)}
[data-fjord-chart] canvas{animation:fj-chart-in ${time} ${ease}}
[data-fjord-chart] :is(.fj-chart-draw,.fj-chart-fill,.fj-chart-sweep,.fj-chart-seq>:not(text),.fj-chart-grow>rect,.fj-chart-wide rect){animation:fj-chart-fade ${entry} ${ease} backwards}
[data-fjord-chart] path.fj-chart-draw{animation-name:fj-chart-draw}
[data-fjord-chart] path.fj-chart-sweep{animation-name:fj-chart-sweep}
[data-fjord-chart] .fj-chart-grow>rect{animation-name:fj-chart-grow;transform-box:view-box;transform-origin:0 var(--fj-chart-base)}
[data-fjord-chart] .fj-chart-wide rect{animation-name:fj-chart-wide;transform-box:fill-box;transform-origin:center}
${Array.from({length:8},(_,i)=>`[data-fjord-chart] :is(.fj-chart-seq,.fj-chart-grow)>:nth-child(n+${i+2}){animation-delay:${i*8+8}ms}`).join('')}
[data-fjord-chart] svg .fj-chart-ghost *{animation:none}
@starting-style{[data-fjord-chart] .fj-chart-ghost{opacity:1}[data-fjord-chart] g[data-fj-return]{opacity:0}}
}}
[data-fjord-chart] .fj-chart-ghost{opacity:0}
[data-fjord-chart] .fj-chart-key{width:.8em;height:.8em;margin-inline-end:.3em;vertical-align:-.05em;border-radius:2px}
@media(forced-colors:active){[data-fjord-chart] .fj-chart-pat>rect:first-child{fill:Canvas;fill-opacity:1}[data-fjord-chart] .fj-chart-pat>.fj-chart-ink{fill:CanvasText}}
@media(forced-colors:active),(prefers-contrast:more){${plain('')}}
${plain('[data-fjord-preset=contrast] ')}`

export function Chart({config, syncGroup, material, finish, brush, liquid}: ChartProps) {
  const error = useMemo(() => chartIssue(config), [config])
  return <figure className="fj-card" data-fjord-chart={error ? 'invalid' : config.kind} data-fjord-material={material}
    data-fjord-liquid={liquid || undefined} data-fjord-finish={finish === 'glow' ? finish : liquid ? 'liquid' : undefined}>
    <figcaption>{config.title}</figcaption>
    {error ? <p>{error}</p> : <ChartBody key={config.kind} config={config} syncGroup={syncGroup} liquid={liquid} finish={finish} brush={brush}/>}
  </figure>
}

function ChartBody({config, syncGroup, finish, brush, liquid}: ChartProps) {
  const {kind, labels, title, series} = config
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [selected, setSelected] = useState<{label:string; index:number} | null>(null)
  const ownsSelection = useRef(false)
  const [hidden, setHidden] = useState<string[]>([])
  const [expanded, setExpanded] = useState(false)
  const [pending, setPending] = useState<ChartFormat | null>(null)
  const [error, setError] = useState(false)
  // The brush narrows the plot only. The table and CSV keep every label.
  const last = labels.length - 1
  const brushable = !!brush && brushed.includes(kind) && last > 1
  // Legend changes keep the series that leaves as a fading copy, and mark the one that returns.
  // Each hide keeps its own copy and timer, so quick toggles never cut an earlier fade short.
  type Leaving = {key:number; series:PlotProps['series']; domain?:readonly [number,number]; name:string}
  const [leaving, setLeaving] = useState<Leaving[]>([])
  const [returning, setReturning] = useState<string[]>([])
  const leaveKey = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear() }, [])
  function leave(entry: Omit<Leaving,'key'>) {
    const key = ++leaveKey.current
    setLeaving(list => [...list,{...entry,key}])
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setLeaving(list => list.filter(item => item.key !== key))
    }, 300)
    timers.current.add(timer)
  }
  const [span, setSpan] = useState([0, Infinity])
  // New labels, such as another period, start at the full span without leftover fading copies.
  const labelKey = labels.join('\u0000')
  const firstLabels = useRef(labelKey)
  useEffect(() => {
    if (firstLabels.current === labelKey) return
    firstLabels.current = labelKey
    setSpan([0, Infinity])
    setLeaving([])
  }, [labelKey])
  const from = brushable ? Math.min(span[0], last - 1) : 0
  const to = brushable ? Math.min(Math.max(span[1], from + 1), last) : last
  // Preserve the category through filtering and reordering, never the old position.
  const position = selected === null ? -1 : labels[selected.index] === selected.label
    ? selected.index : labels.indexOf(selected.label)
  // A label the brush has moved past is no longer inspected, so the readout and slider agree with the plot.
  const active = position < from || position > to ? null : position
  const dense = kind === 'sparkline' && to - from >= 999
  const toggle = switchable.includes(kind) && series.length > 1
  const colored = useMemo(() => series.map((s,i) => ({...s,
    // Keep explicit colours distinct from the lowercase palette selectors.
    // Numeric hex has no case, so spell it with an opaque alpha channel.
    color:s.color && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(s.color)
      ? /^#\d{6}$/.test(s.color) ? s.color + 'ff' : s.color.toUpperCase()
      : palette[i % palette.length],
    pattern:!filled(kind,i,series.length) ? undefined : patterns.includes(s.pattern as never) ? s.pattern
      : config.patterns ? patterns[i % patterns.length] : undefined,
  })), [series,config.patterns,kind])
  useEffect(() => {
    // Removed series must not silently hide all entries in a replacement dataset.
    setHidden(previous => {
      if (!previous.length) return previous
      const next = previous.filter(name => series.some(s => s.name === name))
      return next.length === series.length ? [] : next.length === previous.length ? previous : next
    })
  }, [series])
  const visible = useMemo(() => {
    const items = colored.filter(s => !hidden.includes(s.name))
    return items.length ? items : colored
  }, [colored, hidden])
  const event = syncGroup && 'fjord:inspect:' + syncGroup
  useEffect(() => {
    setSelected(null)
    ownsSelection.current = false
    if (!event) return
    const listen = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail || detail.source === id) return
      ownsSelection.current = false
      setSelected(typeof detail.label === 'string' ? {label:detail.label,index:-1} : null)
    }
    document.addEventListener(event,listen)
    return () => {
      document.removeEventListener(event,listen)
      if (ownsSelection.current)
        document.dispatchEvent(new window.CustomEvent(event,{detail:{source:id,label:null}}))
    }
  }, [id,event])
  function select(i: number | null) {
    const label = i === null ? null : labels[i]
    ownsSelection.current = i !== null
    setSelected(i === null ? null : {label:labels[i],index:i})
    if (event) document.dispatchEvent(new window.CustomEvent(event,{detail:{source:id,label}}))
  }
  useEffect(() => {
    if (selected && active === null) {
      if (ownsSelection.current) select(null)
      else setSelected(null)
    }
  }, [selected,active])
  useEffect(() => {
    if (!pending || !svg.current) return
    setError(false)
    downloadChart(svg.current, config, pending).catch(() => setError(true)).finally(() => setPending(null))
  }, [pending])
  // A brushed SVG plot keeps every label and maps the span onto its width, so
  // paths, bars and points ease between spans. The canvas and very long
  // series draw the span alone. Keep array identity while the span is
  // unchanged so the canvas is not redrawn.
  const morph = brushable && !dense && labels.length <= morphable
  const sliced = !morph && to - from !== last
  const view = useMemo(() => !sliced ? {labels,series:visible} : {
    labels:labels.slice(from,to + 1),
    series:visible.map(s => ({...s,values:s.values.slice(from,to + 1)})),
  }, [labels,visible,from,to,sliced])
  const glow = finish === 'glow'
  const domain = morph ? [from,to] as const : undefined
  const shift = sliced ? from : 0
  const props: PlotProps = {...config,...view,id,glow,liquid,domain,returning,select:i => select(i + shift),
    active:active === null ? null : active - shift}
  function flip(name: string, shown: boolean) {
    if (shown) {
      setHidden([...hidden,name])
      // A series leaving is no longer returning, so its fading copy must not fade in as well.
      setReturning(list => list.includes(name) ? list.filter(n => n !== name) : list)
      if (!dense && moving(svg.current)) leave({series:view.series,domain,name})
    } else {
      setHidden(hidden.filter(n => n !== name))
      setReturning([name])
      setLeaving(list => list.some(item => item.name === name) ? list.filter(item => item.name !== name) : list)
    }
  }
  const index = active ?? from
  const readout = [labels[index],...visible.map(s => s.name + ' ' + s.values[index])].join(' · ')
  const drawn = !dense || (pending && pending !== 'csv')
  return <div onKeyDown={e => { if (e.key === 'Escape') select(null) }}>
    <style>{style}</style>
    <div className="fj-chart-row">
      {colored.map((s,i) => {
        const shown = visible.includes(s)
        const swatch = pattern(id + '-key-' + i,s.pattern,s.color,.4)
        const label = <>{swatch ? <svg className="fj-chart-key" viewBox="0 0 12 12" aria-hidden="true">
          <defs>{swatch}</defs><rect width="12" height="12" fill={'url(#' + id + '-key-' + i + ')'} stroke={s.color}/>
        </svg> : <span aria-hidden="true" style={{color:shade(s.color)}}>● </span>}{s.name}</>
        return toggle ? <button type="button" key={s.name} aria-pressed={shown}
          disabled={shown && visible.length === 1}
          onClick={() => flip(s.name,shown)}>{label}</button>
          : <span key={i}>{label}</span>
      })}
    </div>
    <div className="fj-chart-stage">
      {dense && <DenseSparkline {...props}/>}
      <svg ref={svg} viewBox="0 0 640 300" aria-hidden="true" style={{display:dense?'none':'block',width:'100%'}}>
        {glow && drawn && <filter id={id+'-glow'} filterUnits="userSpaceOnUse" x="0" y="0" width="640" height="300">
          {/* Light through glass: a wide soft bloom, a tighter glow, then the mark itself. */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="wide"/>
          <feComponentTransfer in="wide" result="bloom"><feFuncA type="linear" slope="1.8"/></feComponentTransfer>
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="near"/>
          <feMerge><feMergeNode in="bloom"/><feMergeNode in="near"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>}
        {drawn && draw(props)}
        {drawn && leaving.map(item => <Fragment key={item.key}>
          {draw({...props,series:item.series,domain:item.domain,active:null,returning:undefined,ghost:[item.name]})}
        </Fragment>)}
      </svg>
    </div>
    <div className="fj-chart-readout">{active === null && labels.length > 1 ? 'Select a point or use the slider.' : readout}</div>
    {labels.length > 1 && <input type="range" aria-label={'Inspect '+title} aria-valuetext={readout}
      style={{width:'100%',margin:'4px 0',height:28}} min={from} max={to} value={index}
      onFocus={() => select(index)} onChange={e => select(e.currentTarget.valueAsNumber)}/>}
    {brushable && <div className="fj-chart-row" role="group" aria-label={'Range shown in '+title}>
      {[from,to].map((value,end) => <label key={end}>{end ? 'To' : 'From'}
        <input type="range" min={0} max={last} value={value} aria-valuetext={labels[value]}
          aria-label={(end ? 'End' : 'Start')+' of range shown in '+title}
          onChange={e => { const n = e.currentTarget.valueAsNumber; setSpan(end ? [from,Math.max(n,from + 1)] : [Math.min(n,to - 1),to]) }}/>
        <span>{labels[value]}</span></label>)}
    </div>}
    <details onToggle={e => setExpanded(e.currentTarget.open)}>
      <summary>View data</summary>
      {expanded && <div style={{overflowX:'auto'}} tabIndex={0} role="region" aria-label={title+' data'}>
        <table aria-label={title}><thead><tr><th scope="col">Label</th>{series.map((s,j)=><th key={j} scope="col">{s.name}</th>)}</tr></thead>
        <tbody>{labels.map((label,i)=><tr key={i}><th scope="row">{label}</th>{series.map((s,j)=><td key={j}>{s.values[i]}</td>)}</tr>)}</tbody></table>
      </div>}
    </details>
    <div className="fj-chart-row">{(['csv','svg','png'] as const).map(format =>
      <button key={format} type="button" aria-disabled={!!pending} onClick={() => { if (!pending) setPending(format) }}
        aria-label={'Download '+format.toUpperCase()+' for '+title}>{format.toUpperCase()}</button>)}</div>
    {error && <p role="alert">Download failed. Try another format.</p>}
  </div>
}

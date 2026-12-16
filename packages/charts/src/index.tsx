import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChartConfig, PlotProps } from './types.js'
import { plot } from './plots.js'
import { advanced } from './advanced.js'
import { DenseSparkline } from './dense.js'
import { downloadChart, type ChartFormat } from './exports.js'

export type { ChartConfig, ChartKind, ChartSeries } from './types.js'
export { chartCSV, downloadChart, type ChartFormat } from './exports.js'

export interface ChartProps {
  config: ChartConfig
  /** Link charts in the same document by matching category label. */
  syncGroup?: string
  material?: 'glass' | 'solid' | 'frosted' | 'crystal' | 'elevated'
}

const palette = ['#087dba','#cb571b','#008573','#9554cf','#bd427c','#807400']
const single = ['gauge','waterfall','funnel','treemap','sankey']

const switchable = ['area','sparkline','stacked-area','stacked-bar','grouped-bar','heatmap']
const kinds = new Set([...single,...switchable,'combo','scatter','bubble'])

function validate({ kind, labels, series }: ChartConfig) {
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
  if (kind === 'sankey' && labels.some(l => l.split('→').length !== 2 || l.split('→').some(s => !s.trim())))
    return 'Label each flow as Source → Destination.'
}

const style = `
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
@keyframes fj-chart-in{from{opacity:.45;transform:translateY(3px)}}
@media(prefers-reduced-motion:no-preference){
[data-fjord-chart] .fj-chart-stage{animation:fj-chart-in .22s ease-out}
:is([data-fjord-motion=reduced],[data-fjord-motion=none]) [data-fjord-chart] .fj-chart-stage{animation:none}
[data-fjord-chart] :is(rect,circle,path){transition:fill-opacity .14s,stroke-width .14s}
:is([data-fjord-motion=reduced],[data-fjord-motion=none]) [data-fjord-chart] *{transition:none}
}`

export function Chart({config, syncGroup, material}: ChartProps) {
  const error = useMemo(() => validate(config), [config])
  return <figure className="fj-card" data-fjord-chart={error ? 'invalid' : config.kind} data-fjord-material={material}>
    <figcaption>{config.title}</figcaption>
    {error ? <p>{error}</p> : <ChartBody key={config.kind} config={config} syncGroup={syncGroup}/>}
  </figure>
}

function ChartBody({config, syncGroup}: ChartProps) {
  const {kind, labels, title, series} = config
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [selected, setSelected] = useState<{label:string; index:number} | null>(null)
  const ownsSelection = useRef(false)
  const [hidden, setHidden] = useState<string[]>([])
  const [expanded, setExpanded] = useState(false)
  const [pending, setPending] = useState<ChartFormat | null>(null)
  const [error, setError] = useState(false)
  // Preserve the category through filtering and reordering, never the old position.
  const position = selected === null ? -1 : labels[selected.index] === selected.label
    ? selected.index : labels.indexOf(selected.label)
  const active = position < 0 ? null : position
  const dense = kind === 'sparkline' && labels.length >= 1000
  const toggle = switchable.includes(kind) && series.length > 1
  const colored = useMemo(() => series.map((s,i) => ({...s,
    color:s.color && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(s.color) ? s.color : palette[i % palette.length]
  })), [series])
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
  const props: PlotProps = {...config,series:visible,id,active,select}
  const index = active ?? 0
  const frame = useMemo(() => JSON.stringify(dense ? [labels.length, visible.map(s=>s.name)] : [labels, visible]), [dense,labels,visible])
  const readout = [labels[index],...visible.map(s => s.name + ' ' + s.values[index])].join(' · ')
  return <div onKeyDown={e => { if (e.key === 'Escape') select(null) }}>
    <style>{style}</style>
    <div className="fj-chart-row">
      {colored.map((s,i) => {
        const shown = visible.includes(s)
        const label = <><span aria-hidden="true" style={{color:s.color}}>● </span>{s.name}</>
        return toggle ? <button type="button" key={s.name} aria-pressed={shown}
          disabled={shown && visible.length === 1}
          onClick={() => setHidden(shown ? [...hidden,s.name] : hidden.filter(name => name !== s.name))}>{label}</button>
          : <span key={i}>{label}</span>
      })}
    </div>
    <div className="fj-chart-stage" key={frame}>
      {dense && <DenseSparkline {...props}/>}
      <svg ref={svg} viewBox="0 0 640 300" aria-hidden="true" style={{display:dense?'none':'block',width:'100%'}}>
        {(!dense || (pending && pending !== 'csv')) && (advanced(props) ?? plot(props))}
      </svg>
    </div>
    <div className="fj-chart-readout">{active === null && labels.length > 1 ? 'Select a point or use the slider.' : readout}</div>
    {labels.length > 1 && <input type="range" aria-label={'Inspect '+title} aria-valuetext={readout}
      style={{width:'100%',margin:'4px 0',height:28}} min={0} max={labels.length-1} value={index}
      onFocus={() => select(index)} onChange={e => select(e.currentTarget.valueAsNumber)}/>}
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

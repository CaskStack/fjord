import { useId, useState, type ReactNode } from 'react'
import { useChartTip } from './chart-tip.js'
import type { MaterialProps } from './material.js'
import type { ChartPoint } from './charts.js'

type InteractiveChartProps = MaterialProps & {
  label: string
  /** Zero-based slice or time index. */
  selected?: number
  defaultSelected?: number
  onSelect?: (index: number) => void
  formatValue?: (value: number) => string
  className?: string
}

export type DonutChartProps = InteractiveChartProps & {
  data: readonly ChartPoint[]
}

export type TrendChartProps = InteractiveChartProps & {
  labels: readonly string[]
  series: readonly {label: string, values: readonly number[]}[]
}

function useSelection(props: InteractiveChartProps, count: number, fallback: number) {
  const [local, update] = useState(props.defaultSelected)
  const index = props.selected ?? local ?? fallback
  const active = Number.isInteger(index) && index >= 0 && index < count ? index : fallback
  function select(i: number) {
    if (props.selected === undefined) update(i)
    props.onSelect?.(i)
  }
  return {active, select}
}

function Frame({label, className, material, children}: InteractiveChartProps & {children: ReactNode}) {
  const id = useId()
  return <figure data-fjord-material={material} aria-labelledby={id} className={['fj-chart fj-analytics fj-pane', className].filter(Boolean).join(' ')}>
    <figcaption id={id}>{label}</figcaption>
    {children}
  </figure>
}

function DataTable({label, columns, rows}: {label:string, columns:string[], rows:string[][]}) {
  return <details>
    <summary>View data table</summary>
    <table className="fj-table" aria-label={label}>
      <thead><tr>{columns.map((text,i) => <th key={i} scope="col">{text}</th>)}</tr></thead>
      <tbody>{rows.map(([heading,...cells],i) => <tr key={i}>
        <th scope="row">{heading}</th>{cells.map((value,j) => <td key={j}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </details>
}

const color = (i:number) => 'var(--fj-series-' + (i % 6 + 1) + ')'
const dash = ['', '7 4', '2 4', '8 3 2 3']

export function DonutChart(props: DonutChartProps) {
  const {data, formatValue = String} = props
  const {active, select} = useSelection(props, data.length, 0)
  const tip = useChartTip(data.length)
  const total = data.reduce((sum, point) => sum + point.value, 0)
  if (!data.length || !Number.isFinite(total) || data.some(p => p.value < 0)) {
    return <Frame {...props}><p>{!data.length ? 'No data available.' : 'Use nonnegative values with a finite total.'}</p></Frame>
  }

  let offset = 0
  const slices = data.map(({label,value}) => {
    const share = total ? value / total * 100 : 0
    const start = offset
    offset += share
    return {label, value:formatValue(value), share, start, percent: Number(share.toFixed(1)) + '%'}
  })
  const current = slices[active]
  return <Frame {...props}>
    <div className="fj-donut" onPointerLeave={tip.leave}>
      {tip.render(i=>slices[i].label+': '+slices[i].value+' · '+slices[i].percent)}
      <div className="fj-donut-wheel">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" transform="rotate(-90)">
          {!total && <circle cx="60" cy="60" r="47" stroke="var(--fj-line)" strokeWidth="16"/>}
          {slices.map(({share,start},i) => {
            const gap = share === 100 ? 0 : Math.min(0.6, share * .2)
            return share > 0 && <circle key={i} cx="60" cy="60" r="47" pathLength="100"
              strokeDasharray={(share-gap)+' 100'} strokeDashoffset={-start-gap/2}
              stroke={color(i)} strokeWidth={i === active ? 21 : 15} onPointerMove={()=>tip.setHover(i)} onClick={() => select(i)}/>
          })}
        </svg>
        <div role="status" aria-atomic="true"><strong>{current.percent}</strong>{current.label}</div>
      </div>
      <div className="fj-donut-legend">
        {slices.map(({label,value,percent},i) => <button key={i} type="button" {...tip.point(i)} aria-pressed={i === active}
          onClick={() => select(i)}>
          <span style={{background:color(i)}}/>{label}<strong>{value}<span className="fj-donut-share">, {percent}</span></strong>
        </button>)}
      </div>
    </div>
    <DataTable label={props.label} columns={['Category','Value','Share']}
      rows={slices.map(s => [s.label,s.value,s.percent])}/>
  </Frame>
}

export function TrendChart(props: TrendChartProps) {
  const {labels, series, formatValue = String} = props
  const {active, select} = useSelection(props, labels.length, labels.length-1)
  const tip = useChartTip(labels.length)
  if (!labels.length || !series.length) return <Frame {...props}><p>No data available.</p></Frame>
  if (series.some(s => s.values.length !== labels.length || s.values.some(value => !Number.isFinite(value)))) {
    return <Frame {...props}><p>Provide one finite value per label in each series.</p></Frame>
  }

  // Normalize before subtraction so even opposite extremes stay finite.
  let min = 0, max = 0
  for (const {values} of series) for (const value of values) {
    min = Math.min(value, min)
    max = Math.max(value, max)
  }
  const scale = Math.max(-min,max) || 1
  const low = min / scale
  const high = min === max ? 1 : max / scale
  const x = (i:number) => (i+.5) * 100 / labels.length
  const y = (v:number) => 5 + 90 * (high - v/scale) / (high-low)
  const ticks = [max || (min ? 0 : 1), max || min ? max/2 + min/2 : .5, min]
  const rows = labels.map((label,i) => [label,...series.map(s => formatValue(s.values[i]))])
  const readout = (i:number) => [labels[i],...series.map((s,j) => s.label+' '+rows[i][j+1])].join(', ')
  return <Frame {...props}>
    <div className="fj-trend-key" role="status" aria-atomic="true">
      <strong>{labels[active]}</strong>
      {series.map(({label},i) => <span key={i}>
        <svg width="24" height="8" aria-hidden="true">
          <path d="M0 4H24" stroke={color(i)} strokeWidth="3" strokeDasharray={dash[i%dash.length]}/>
        </svg>{label} <strong>{rows[active][i+1]}</strong>
      </span>)}
    </div>
    <div className="fj-chart-grid" onPointerLeave={tip.leave}>
      {tip.render(readout)}
      <div className="fj-chart-axis" aria-hidden="true">
        {ticks.map((value,i) => <span key={i}>{formatValue(value)}</span>)}
      </div>
      <div className="fj-chart-scroll">
        <div className="fj-chart-plot" style={{minWidth:labels.length*2.65+'rem'}}>
          <svg aria-hidden="true" width="100%" height="100%">
            {ticks.map((tick,i) => <line key={i} x1="0" x2="100%" y1={y(tick)+'%'} y2={y(tick)+'%'}
              stroke="var(--fj-line)"/>)}
            <line x1={x(active)+'%'} x2={x(active)+'%'} y1="0" y2="100%" stroke="var(--fj-border)"/>
            {series.map(({values},i) => <g key={i} stroke={color(i)}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={values.map((v,j) => x(j)+','+y(v)).join(' ')} strokeWidth="2.5"
                  strokeDasharray={dash[i%dash.length]} strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke"/>
              </svg>
              {values.map((v,j) => <circle key={j} cx={x(j)+'%'} cy={y(v)+'%'} r={active === j ? 5 : 2.5}
                strokeWidth="2.5" fill="var(--fj-surface)"/>)}
            </g>)}
          </svg>
          <div className="fj-chart-targets">
            {labels.map((label,i) => <button key={i} type="button" {...tip.point(i)} aria-pressed={i === active}
              aria-label={readout(i)}
              onClick={() => select(i)}><span>{label}</span></button>)}
          </div>
        </div>
      </div>
    </div>
    <DataTable label={props.label} columns={['Period',...series.map(s => s.label)]} rows={rows}/>
  </Frame>
}

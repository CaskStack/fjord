import { useId, type CSSProperties, type ReactNode } from 'react'
import { useChartTip } from './chart-tip.js'
import type { MaterialProps } from './material.js'

export type ChartPoint = { label: string; value: number }

export type ChartProps = MaterialProps & {
  title: string
  description?: string
  data: readonly ChartPoint[]
  formatValue?: (value: number) => string
}

export type MetricCardProps = MaterialProps & {
  label: string
  value: ReactNode
  /** Percentage points to display, e.g. 12.5 displays +12.5%. */
  change?: number
  comparison?: string
}

export function MetricCard({ label, value, change, comparison, material }: MetricCardProps) {
  return (
    <dl data-fjord-material={material} className="fj-card fj-metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {typeof change === 'number' && Number.isFinite(change) &&
        <dd className="fj-metric-comparison">
          <span data-direction={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>
            {change > 0 ? '+' : ''}{change}%
          </span>
          {comparison && ' ' + comparison}
        </dd>}
    </dl>
  )
}

function Chart({ kind, material, title, description, data, formatValue = String }: ChartProps & { kind: 'line' | 'bar' }) {
  const id = useId()
  const tip = useChartTip(data.length)
  const active = tip.inspect
  const invalid = data.some(point => !Number.isFinite(point.value))
  if (!data.length || invalid) {
    return <figure data-fjord-material={material} className="fj-card fj-chart">
      <figcaption>{title}</figcaption>
      <p>{invalid ? 'All chart values must be finite numbers.' : 'No data available.'}</p>
    </figure>
  }

  // Keep zero in view. Mixed signs use a symmetric range so the baseline
  // stays legible even when one side has much smaller values.
  const magnitude = data.reduce((n, point) => Math.max(n, Math.abs(point.value)), 0) || 1
  const low = data.some(point => point.value < 0) ? -1 : 0
  const high = !low || data.some(point => point.value > 0) ? 1 : 0
  const y = (value: number) => 5 + 90 * ((high - value / magnitude) / (high - low))
  const baseline = y(0)
  const ticks = [high, (high + low) / 2, low]
  const points = data.map(({ value, label }, i) => ({
    x: (i + 0.5) / data.length * 100,
    y: y(value),
    text: formatValue(value),
    label,
  }))
  const current = points[active ?? points.length - 1] ?? points[points.length - 1]
  const coordinates = points.map(point => point.x + ',' + point.y).join(' ')
  return (
    <figure data-fjord-material={material} className="fj-card fj-chart" aria-labelledby={id}>
      <figcaption id={id}>{title}</figcaption>
      {description && <p>{description}</p>}
      <div className="fj-chart-readout">
        {current.label} <strong>{current.text}</strong>
      </div>
      <div className="fj-chart-grid" onPointerLeave={tip.leave}>
        {tip.render(i=>points[i].label+': '+points[i].text)}
        <div className="fj-chart-axis" aria-hidden="true">
          {ticks.map(tick => <span key={tick}>{formatValue(tick * magnitude)}</span>)}
        </div>
        <div className="fj-chart-scroll">
          <div className="fj-chart-plot" style={{ minWidth: points.length * 3.25 + 'rem' }}>
            <svg role="img" aria-labelledby={id + '-title'} width="100%" height="100%"
              style={{ '--fj-chart-base': baseline + '%' } as CSSProperties}>
              <title id={id + '-title'}>{title + ' ' + kind + ' chart. Values are in the data table below.'}</title>
              {ticks.map(tick =>
                <line key={tick} x1="0" x2="100%" y1={y(tick * magnitude) + '%'} y2={y(tick * magnitude) + '%'}
                  stroke={tick === 0 ? 'var(--fj-border)' : 'var(--fj-line)'} />)}
              {kind === 'line' && points.length > 1 &&
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id={id + '-fade'} x2="0" y2="1">
                      <stop stopColor="currentColor" stopOpacity=".23" />
                      <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
                    </linearGradient>
                  </defs>
                  <polygon points={points[0].x + ',' + baseline + ' ' + coordinates + ' ' + points.at(-1)!.x + ',' + baseline}
                    fill={'url(#' + id + '-fade)'} />
                  <polyline points={coordinates} stroke="currentColor" strokeWidth="2.5"
                    strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
                </svg>}
              {points.map((point, i) => kind === 'line'
                ? <circle key={i} cx={point.x + '%'} cy={point.y + '%'} r={active === i ? 6 : 4}
                    stroke="currentColor" strokeWidth="2.5" fill="var(--fj-surface)" />
                : <rect key={i} x={point.x - 28 / points.length + '%'} y={Math.min(point.y, baseline) + '%'}
                    width={56 / points.length + '%'} height={Math.abs(point.y - baseline) + '%'}
                    rx="4" fill="currentColor" opacity={active === null || active === i ? 1 : .68} />)}
            </svg>
            <div className="fj-chart-targets">
              {points.map(({ label, text }, i) =>
                <button type="button" key={i} aria-label={label + ': ' + text}
                  {...tip.point(i)} onClick={()=>tip.setHover(i)}>
                  <span>{label}</span>
                </button>)}
            </div>
          </div>
        </div>
      </div>
      <details>
        <summary>View data table</summary>
        <table className="fj-table" aria-label={title}>
          <thead><tr><th scope="col">Label</th><th scope="col">Value</th></tr></thead>
          <tbody>{points.map(({label, text}, i) =>
            <tr key={i}><th scope="row">{label}</th><td>{text}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

export function BarChart(props: ChartProps) {
  return <Chart {...props} kind="bar" />
}

export function LineChart(props: ChartProps) {
  return <Chart {...props} kind="line" />
}

import type { ReactNode } from 'react'
import type { PlotProps } from './types.js'

const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 })
function tick(n: number) {
  if (n === 0) return '0'
  return Math.abs(n) >= 10000 || Math.abs(n) < .01 ? n.toExponential(1) : compact.format(n)
}

function shorten(label: string, limit: number) {
  const chars = Array.from(label)
  return chars.length <= limit ? label : chars.slice(0, limit - 1).join('') + '…'
}

export function plot({ id, kind, labels, series, active, select }: PlotProps): ReactNode {
  const heat = kind === 'heatmap'
  const spark = kind === 'sparkline'
  const stacked = kind === 'stacked-bar' || kind === 'stacked-area'
  const left = spark ? 8 : heat ? 128 : 88
  const right = spark ? 632 : 624
  const top = 16
  const bottom = spark ? 284 : 260
  const step = (right - left) / labels.length
  const x = (i: number) => left + (i + .5) * step

  // Normalize before summing to avoid overflowing the range for mixed extremes.
  const magnitude = series.reduce((max, s) =>
    s.values.reduce((m, v) => Math.max(m, Math.abs(v)), max), 0) || 1
  const positive = labels.map(() => 0)
  const negative = labels.map(() => 0)
  const rows = series.map(({ values }) => values.map((value, i) => {
    const v = value / magnitude
    const side = v < 0 ? negative : positive
    const start = stacked ? side[i] : 0
    const end = start + v
    side[i] = stacked ? end : v < 0 ? Math.min(v, side[i]) : Math.max(v, side[i])
    return { start, end, v }
  }))
  const low = negative.reduce((a,b) => Math.min(a,b), 0)
  const high = positive.reduce((a,b) => Math.max(a,b), 0) || (low ? 0 : 1)
  const y = (v: number) => top + (bottom - top) * ((high - v) / (high - low))
  const ticks = low && high ? [low, 0, high] : [low, (low + high) / 2, high]
  const stride = Math.ceil(labels.length / 7)
  const rowHeight = (bottom - top) / series.length
  const barCount = kind === 'combo' ? series.length - 1 : kind === 'grouped-bar' ? series.length : 1
  const barWidth = Math.min(step * .76 / Math.max(1, barCount), 76)

  function draw(row: typeof rows[number], j: number) {
    const { color, name } = series[j]
    if (heat) {
      const h = rowHeight * .95
      const cy = top + (j + .5) * rowHeight
      return <g key={j} fill={color}>
        <text x={left - 10} y={cy} textAnchor="end" dominantBaseline="middle"
          fill="currentColor" fontSize={Math.min(15, rowHeight * .85)}>{shorten(name, 12)}</text>
        {row.map(({ v }, i) =>
          <rect key={i} x={x(i) - .48 * step} y={cy - h / 2} width={step * .96}
            height={h} rx={Math.min(6, step * .12)} fillOpacity={.08 + .92 * (v - low) / (high - low)} />)}
      </g>
    }
    if (kind === 'grouped-bar' || kind === 'stacked-bar' || (kind === 'combo' && j < barCount)) {
      const offset = stacked ? -.5 : j - barCount / 2
      return <g key={j} fill={color}>
        {row.map(({ start, end }, i) =>
          <rect key={i} x={x(i) + (offset + .04) * barWidth} width={barWidth * .92}
            y={Math.min(y(start), y(end))} height={Math.abs(y(end) - y(start))}
            rx={stacked ? 0 : Math.min(5, barWidth * .15)} opacity={active === null || active === i ? 1 : .65} />)}
      </g>
    }

    // A stacked layer can switch sides of zero. Split it into runs so the
    // polygon never joins an upper stack to the base of a lower one.
    const gradient = id + '-area-' + j
    const bands: ReactNode[] = []
    let edge: string[] = []
    let base: string[] = []
    const flush = () => {
      if (edge.length > 1) bands.push(<g key={bands.length}>
        {!spark && kind !== 'combo' && <polygon points={edge.concat(base.reverse()).join(' ')}
          fill={'url(#' + gradient + ')'} />}
        <polyline points={edge.join(' ')} fill="none" stroke={color} strokeLinejoin="round"
          strokeLinecap="round" strokeWidth={spark ? 4 : 3} />
      </g>)
      edge = []
      base = []
    }
    row.forEach(({ start, end, v }, i) => {
      const previous = row[i - 1]
      if (stacked && previous && (previous.v < 0) !== (v < 0)) {
        const fraction = previous.v / (previous.v - v)
        const cross = x(i - 1) + step * fraction
        const from = cross + ',' + y(previous.start)
        edge.push(from)
        base.push(from)
        flush()
        const to = cross + ',' + y(start)
        edge.push(to)
        base.push(to)
      }
      edge.push(x(i) + ',' + y(end))
      base.push(x(i) + ',' + y(start))
    })
    flush()
    return <g key={j}>
      {!spark && kind !== 'combo' && <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="0"
          y1={top} y2={bottom}>
          {high !== 0 && <stop stopColor={color} stopOpacity={stacked ? .68 : .4} />}
          <stop offset={high / (high - low)}
            stopColor={color} stopOpacity={stacked ? .32 : .06} />
          {low !== 0 && <stop offset="1" stopColor={color} stopOpacity={stacked ? .68 : .4} />}
        </linearGradient>
      </defs>}
      {bands}
      {row.map(({ end }, i) => i === active || row.length === 1 || (!spark && step >= 20)
        ? <circle key={i} fill={color} cx={x(i)} cy={y(end)} r={i === active ? 6 : 3.5} />
        : null)}
    </g>
  }

  return <g fontSize="15" fill="currentColor">
    {!spark && !heat && ticks.map((v, i) => {
      const n = v * magnitude
      return <g key={i}>
        <text x={left - 9} y={y(v)} textAnchor="end" dominantBaseline="middle">
          {Number.isFinite(n) ? tick(n) : (v * (magnitude / 1e308)).toFixed(1) + 'e308'}
        </text>
        <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="currentColor"
          strokeOpacity={v === 0 ? .55 : .2} strokeDasharray={v === 0 ? undefined : '4 5'} />
      </g>
    })}
    {rows.map(draw)}
    {!spark && labels.map((label, i) => i % stride === 0 &&
      <text key={i} x={Math.max(left + 25, Math.min(right - 25, x(i)))} y={285} textAnchor="middle" fontWeight={active === i ? 700 : 400}>
        {shorten(label, Math.min(12, Math.floor(step * stride / 10)))}
      </text>)}
    {active !== null && <line x1={x(active)} x2={x(active)} y1={top} y2={bottom}
      stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" opacity=".75" />}
    {labels.map((_, i) => <rect key={i} x={left + i * step} width={step} height={300}
      fill="transparent" onPointerEnter={() => select(i)} onClick={() => select(i)} />)}
  </g>
}

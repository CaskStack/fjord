import { glowColor } from './colors.js'
import type { CSSProperties, ReactNode } from 'react'
import type { ChartPattern, PlotProps } from './types.js'

const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 })
function tick(n: number) {
  if (n === 0) return '0'
  return Math.abs(n) >= 10000 || Math.abs(n) < .01 ? n.toExponential(1) : compact.format(n)
}

function shorten(label: string, limit: number) {
  const chars = Array.from(label)
  return chars.length <= limit ? label : chars.slice(0, limit - 1).join('') + '…'
}

/** A tile of the series colour with hatching or dots in it, for a fill that does not rely on colour alone. */
export function pattern(id: string, kind: ChartPattern | undefined, color: string, tint = .35): ReactNode {
  if (kind !== 'hatch' && kind !== 'dots') return null
  return <pattern id={id} className="fj-chart-pat" patternUnits="userSpaceOnUse" width="8" height="8"
    patternTransform={kind === 'hatch' ? 'rotate(45)' : undefined}>
    <rect width="8" height="8" fill={color} fillOpacity={tint} />
    {kind === 'hatch' ? <rect className="fj-chart-ink" width="3" height="8" fill={color} />
      : <circle className="fj-chart-ink" cx="4" cy="4" r="2" fill={color} />}
  </pattern>
}

export function plot({ id, kind, labels, series, active, select, glow, liquid, domain, ghost, returning }: PlotProps): ReactNode {
  const heat = kind === 'heatmap'
  const spark = kind === 'sparkline'
  const stacked = kind === 'stacked-bar' || kind === 'stacked-area'
  const left = spark ? 8 : heat ? 128 : 88
  const right = spark ? 632 : 624
  const top = 16
  const bottom = spark ? 284 : 260
  // The domain maps a span of labels onto the plot width. Paths keep every
  // point so a change of span eases the same geometry instead of a new one.
  const [from, to] = domain ?? [0, labels.length - 1]
  const count = to - from + 1
  const shown = (i: number) => i >= from && i <= to
  const step = (right - left) / count
  const x = (i: number) => left + (i - from + .5) * step
  // Ghost copies use their own ids, one set per leaving series, so their fills never replace the live
  // ones or each other while two copies fade at once.
  const key = ghost ? id + '-ghost-' + ghost.map(name => Array.from(name, c => c.codePointAt(0)!.toString(36)).join('.')).join('-') : id

  // Normalize before summing to avoid overflowing the range for mixed extremes.
  const magnitude = series.reduce((max, s) =>
    s.values.reduce((m, v, i) => shown(i) ? Math.max(m, Math.abs(v)) : m, max), 0) || 1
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
  const low = negative.reduce((a,b,i) => shown(i) ? Math.min(a,b) : a, 0)
  const high = positive.reduce((a,b,i) => shown(i) ? Math.max(a,b) : a, 0) || (low ? 0 : 1)
  // Points outside the span can sit far off the scale. Bound them so the path stays finite.
  const y = (v: number) => Math.max(-3e4, Math.min(3e4, top + (bottom - top) * ((high - v) / (high - low))))
  const ticks = low && high ? [low, 0, high] : [low, (low + high) / 2, high]
  const stride = Math.ceil(count / 7)
  const rowHeight = (bottom - top) / series.length
  const barCount = kind === 'combo' ? series.length - 1 : kind === 'grouped-bar' ? series.length : 1
  const barWidth = Math.min(step * .76 / Math.max(1, barCount), 76)

  // Equally spaced x coordinates. Clamp each tangent to the smaller
  // adjacent rise, flattening extrema so the curve cannot invent peaks.
  function curve(row: typeof rows[number]) {
    const ys=row.map(point=>y(point.end))
    const slopes=ys.map((v,i)=>{
      const a=v-ys[i-1], b=ys[i+1]-v
      return a*b>0 ? Math.sign(a)*Math.min(Math.abs(a),Math.abs(b)) : 0
    })
    return ys.map((v,i)=>i===0 ? 'M'+x(i)+','+v :
      'C'+(x(i-1)+step/3)+','+(ys[i-1]+slopes[i-1]/3)+' '+(x(i)-step/3)+','+(v-slopes[i]/3)+' '+x(i)+','+v).join('')
  }

  const halo = glow ? 'url(#' + id + '-glow)' : undefined
  // Series keep their nodes across legend changes so shared geometry can ease.
  function draw(row: typeof rows[number], j: number) {
    const { color, name } = series[j]
    if (ghost && !ghost.includes(name)) return null
    const fill = series[j].pattern === 'hatch' || series[j].pattern === 'dots' ? key + '-pattern-' + j : null
    const tag = { 'data-fj-return': returning?.includes(name) || undefined }
    if (heat) {
      const h = rowHeight * .95
      const cy = top + (j + .5) * rowHeight
      return <g key={name} fill={color} className="fj-chart-seq" {...tag}>
        <text x={left - 10} y={cy} textAnchor="end" dominantBaseline="middle"
          fill="currentColor" fontSize={Math.min(15, rowHeight * .85)}>{shorten(name, 12)}</text>
        {row.map(({ v }, i) =>
          <rect key={i} x={x(i) - .48 * step} y={cy - h / 2} width={step * .96}
            height={h} rx={Math.min(6, step * .12)} fillOpacity={.08 + .92 * (v - low) / (high - low)}
            stroke={active === i ? 'currentColor' : undefined} strokeWidth="2" />)}
      </g>
    }
    if (kind === 'grouped-bar' || kind === 'stacked-bar' || (kind === 'combo' && j < barCount)) {
      const offset = stacked ? -.5 : j - barCount / 2
      const shade = key + '-bar-' + j
      const glass = liquid && !stacked && !fill
      // Bars grow from the zero line, so stacks and negative values stay joined.
      // Bars outside the span stay in place behind the clip so they slide out.
      return <g key={name} fill={color} className="fj-chart-grow" style={{ '--fj-chart-base': y(0) + 'px' } as CSSProperties} {...tag}>
        {row.map(({ start, end }, i) =>
          <rect key={i} x={x(i) + (offset + .04) * barWidth} width={barWidth * .92}
            y={Math.min(y(start), y(end))} height={Math.abs(y(end) - y(start))}
            className={fill ? 'fj-chart-p' : glow || glass ? 'fj-chart-g' : undefined}
            fill={fill ? 'url(#' + fill + ')' : glow || glass ? 'url(#' + shade + ')' : undefined}
            filter={active === i ? halo : undefined}
            stroke={glass ? 'url(#' + shade + '-rim)' : undefined} strokeWidth={glass ? 1.6 : undefined}
            rx={stacked ? 0 : glass ? Math.min(7,barWidth*.16) : Math.min(5, barWidth * .15)} opacity={active === null || active === i ? 1 : .65} />)}
        {fill && <defs>{pattern(fill, series[j].pattern, color, .4)}</defs>}
        {glass ? <defs>
          <linearGradient id={shade} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".95"/>
            <stop offset=".08" stopColor={color} stopOpacity=".72"/>
            <stop offset=".5" stopColor={color} stopOpacity=".38"/>
            <stop offset=".96" stopColor={color} stopOpacity=".13"/>
            <stop offset="1" stopColor={color} stopOpacity=".25"/>
          </linearGradient>
          <linearGradient id={shade+'-rim'} x2="0" y2="1">
            <stop stopColor="white" stopOpacity=".92"/>
            <stop offset=".09" stopColor={color}/>
            <stop offset=".78" stopColor={color} stopOpacity=".36"/>
            <stop offset="1" stopColor={color} stopOpacity=".65"/>
          </linearGradient>
        </defs> : glow && !fill && <defs>
          <linearGradient id={shade} x2="0" y2="1">
            <stop stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity=".6" />
          </linearGradient>
        </defs>}
      </g>
    }

    // A stacked layer can switch sides of zero. Split it into runs so the
    // polygon never joins an upper stack to the base of a lower one.
    const gradient = key + '-area-' + j
    const bands: ReactNode[] = []
    let edge: string[] = []
    let base: string[] = []
    const flush = () => {
      const line=liquid && !stacked ? curve(row) : 'M'+edge.join('L')
      if (edge.length > 1) bands.push(<g key={bands.length}>
        {!spark && kind !== 'combo' && <path className={fill ? 'fj-chart-fill fj-chart-p' : 'fj-chart-fill fj-chart-g'}
          d={line+'L'+base.reverse().join('L')+'Z'} fill={'url(#' + (fill ?? gradient) + ')'} />}
        <path className="fj-chart-draw" pathLength={1} d={line} fill="none" stroke={color}
          strokeLinejoin="round" strokeLinecap="round" strokeWidth={spark ? 4 : 3} filter={halo} />
        {glow && <path className="fj-chart-draw fj-chart-core" pathLength={1} d={line} fill="none"
          stroke="#fff" strokeLinejoin="round" strokeLinecap="round" strokeWidth={spark ? 1.5 : 1.25}
          style={{'--fj-core': glowColor(color)} as CSSProperties} />}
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
    const lift = glow ? .2 : 0
    return <g key={name} fill={color} {...tag}>
      {!spark && kind !== 'combo' && fill && <defs>{pattern(fill, series[j].pattern, color, stacked ? .3 : .16)}</defs>}
      {!spark && kind !== 'combo' && <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="0"
          y1={top} y2={bottom}>
          {high !== 0 && <stop stopColor={color} stopOpacity={(stacked ? .68 : .4) + lift} />}
          {liquid && high>0 && <stop offset={.57*high/(high-low)} stopColor={color} stopOpacity=".24"/>}
          <stop offset={high / (high - low)}
            stopColor={color} stopOpacity={stacked ? .32 : .06} />
          {low !== 0 && <stop offset="1" stopColor={color} stopOpacity={(stacked ? .68 : .4) + lift} />}
        </linearGradient>
      </defs>}
      {bands}
      <g className="fj-chart-seq">
        {(count === 1 || (!spark && step >= 20)) && row.map(({ end }, i) => shown(i) &&
          <circle key={i} cx={x(i)} cy={y(end)} r={liquid?4.5:3.5} stroke={liquid?'Canvas':undefined} strokeWidth={liquid?1.6:undefined} opacity={active === null || active === i ? 1 : .5} />)}
      </g>
      {active !== null && !ghost && <circle r="6" filter={halo} transform={`translate(${x(active)} ${y(row[active].end)})`} />}
    </g>
  }

  // A clip keeps marks outside the span off the axes and their labels. Its
  // side margin stays under half the gap between bars, so a neighbouring bar
  // never peeks in. Points on the top and bottom edges keep their full size.
  const clip = domain && <clipPath id={key + '-clip'}>
    <rect x={left - Math.min(8, step * .1)} width={right - left + 2 * Math.min(8, step * .1)} y={top - 10} height={bottom - top + 20} />
  </clipPath>
  const marks = domain ? <g clipPath={'url(#' + key + '-clip)'}>{rows.map(draw)}</g> : rows.map(draw)
  if (ghost) return <g className="fj-chart-ghost" pointerEvents="none">{clip}{marks}</g>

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
    {clip}
    {marks}
    {!spark && labels.map((label, i) => shown(i) && (i - from) % stride === 0 &&
      <text key={i} x={Math.max(left + 25, Math.min(right - 25, x(i)))} y={285} textAnchor="middle" fontWeight={active === i ? 700 : 400}>
        {shorten(label, Math.min(12, Math.floor(step * stride / 10)))}
      </text>)}
    {active !== null && <line transform={`translate(${x(active)})`} y1={top} y2={bottom}
      stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" opacity=".75" />}
    {labels.map((_, i) => shown(i) && <rect key={i} x={left + (i - from) * step} width={step} height={300}
      fill="transparent" onPointerEnter={() => select(i)} onClick={() => select(i)} />)}
  </g>
}

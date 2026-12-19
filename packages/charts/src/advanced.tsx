import type { CSSProperties, ReactNode } from 'react'
import type { PlotProps } from './types.js'
import { pattern } from './plots.js'
import { glowColor } from './colors.js'

const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 3, notation: 'compact' })
const format = (v: number) => Math.abs(v) >= 1e15 || (v && Math.abs(v) < .001) ? v.toExponential(1) : compact.format(v)
function short(label: string, n: number) {
  const chars = Array.from(label)
  return chars.length > n ? chars.slice(0, n - 1).join('') + '…' : label
}
const magnitude = (values: readonly number[]) => values.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1

// A patterned single series fills its bars with the tile instead of flat colour.
function tile(p: PlotProps) {
  const { pattern: kind, color } = p.series[0]
  const id = p.id + '-pattern-0'
  const defs = pattern(id, kind, color, .4)
  return { fill: defs ? 'url(#' + id + ')' : color, defs: defs && <defs>{defs}</defs> }
}

const halo = ({ glow, id }: PlotProps, on = true) => glow && on ? 'url(#' + id + '-glow)' : undefined

// The inspected mark keeps full strength and the others soften. Groups that
// hold text pass soft=false so labels keep their contrast and stay sharp.
function mark(p: PlotProps, index: number, soft = true) {
  const { select, active } = p
  return {
    opacity: soft && active !== null && active !== index ? .5 : undefined,
    filter: halo(p, soft && active === index),
    onPointerEnter: () => select(index),
    onClick: () => select(index),
    stroke: active === index ? 'currentColor' : 'none',
    strokeWidth: 2,
    cursor: 'pointer',
  }
}

// Work in normalized coordinates to keep sums and mixed-sign ranges finite.
function scale(values: readonly number[], start: number, end: number, unit = magnitude(values), axisUnit = unit) {
  const low = values.reduce((n, v) => Math.min(n, v / unit), 0)
  const high = values.reduce((n, v) => Math.max(n, v / unit), 0) || (low ? 0 : 1)
  const pos = (v: number) => start + (end - start) * ((v - low) / (high - low))
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const t = low + (high - low) * i / 4
    const value = t * axisUnit
    return { at: pos(t), label: Number.isFinite(value) ? format(value) : (t * (axisUnit / 1e308)).toPrecision(3) + 'e308' }
  })
  return { pos: (v: number) => pos(v / unit), ticks }
}

function dots(p: PlotProps) {
  const [xs, ys, sizes] = p.series
  const x = scale(xs.values, 104, 602)
  const y = scale(ys.values, 234, 28)
  const max = sizes ? magnitude(sizes.values) : 1
  const points = xs.values.map((v, i) => ({
    i, cx: x.pos(v), cy: y.pos(ys.values[i]),
    r: sizes ? 22 * Math.sqrt(sizes.values[i] / max) : 6,
  })).sort((a, b) => b.r - a.r)
  return <g fill="currentColor" fontSize={13}>
    {x.ticks.map(({ at, label }, i) => <g key={i}>
      <path d={`M${at} 28V234`} stroke="currentColor" opacity=".15" />
      <text x={at} y={263} textAnchor="middle">{label}</text>
    </g>)}
    {y.ticks.map(({ at, label }, i) => <g key={i}>
      <path d={`M104 ${at}H602`} stroke="currentColor" opacity=".15" />
      <text x={78} y={at + 4} textAnchor="end">{label}</text>
    </g>)}
    <text x={353} y={289} textAnchor="middle">{short(xs.name, 42)}</text>
    <text transform="translate(13 131) rotate(-90)" textAnchor="middle">{short(ys.name, 24)}</text>
    <g className="fj-chart-seq">{points.map(({ i, ...point }) =>
      <circle key={i} {...point} fill={ys.color} fillOpacity=".65" {...mark(p, i)} />)}</g>
  </g>
}

function waterfall(p: PlotProps) {
  const { values } = p.series[0]
  const unit = magnitude(values)
  const sums = [0]
  for (const v of values) sums.push(sums[sums.length - 1] + v / unit)
  const y = scale(sums, 255, 24, 1, unit)
  const step = 550 / values.length
  const { fill, defs } = tile(p)
  return <g fill="currentColor" fontSize={13}>
    {defs}
    {y.ticks.map(({ at, label }, i) => <g key={i}>
      <path d={`M70 ${at}H620`} stroke="currentColor" opacity=".15" />
      <text x={62} y={at + 4} textAnchor="end">{label}</text>
    </g>)}
    <path d={`M70 ${y.pos(0)}H620`} stroke="currentColor" opacity=".5" />
    {values.map((value, i) => {
      const x = 70 + step * (i + .5)
      const from = y.pos(sums[i]), to = y.pos(sums[i + 1])
      return <g key={i} className="fj-chart-grow" style={{ '--fj-chart-base': from + 'px' } as CSSProperties}>
        {i < values.length - 1 && <path d={`M${x} ${to}h${step}`} stroke="currentColor" strokeDasharray="3 3" />}
        <rect x={x - step * .36} width={step * .72} y={Math.min(from, to)}
          height={Math.max(1, Math.abs(to - from))} fill={fill} className={defs ? 'fj-chart-p' : undefined} fillOpacity={value < 0 ? .45 : .95} {...mark(p, i)} />
        {i % Math.ceil(75 / step) === 0 && <text x={x} y={282} textAnchor="middle">{short(p.labels[i], 9)}</text>}
      </g>
    })}
  </g>
}

function funnel(p: PlotProps) {
  const { values } = p.series[0]
  const max = magnitude(values), h = 272 / values.length
  const { fill, defs } = tile(p)
  return <g fill="currentColor" fontSize={14} className="fj-chart-wide">
    {defs}
    {values.map((v, i) => {
      const width = 372 * (v / max), y = 14 + i * h
      return <g key={i}>
        <rect x={320 - width / 2} y={y} rx={Math.min(5, h / 8)} width={width} height={h * .9}
          fill={fill} className={defs ? 'fj-chart-p' : undefined} fillOpacity={1 - .5 * i / values.length} {...mark(p, i)} />
        {i % Math.ceil(20 / h) === 0 && <g transform={`translate(0 ${y + h * .45 + 5})`}>
          <text x={124} textAnchor="end">{short(p.labels[i], 14)}</text>
          <text x={516}>{format(v)}</text>
        </g>}
      </g>
    })}
  </g>
}

// Partition along the longer dimension, dividing weight near the median.
function treemap(p: PlotProps) {
  const { color, values } = p.series[0]
  const max = magnitude(values)
  const items = values.map((v, i) => ({ weight: v / max, i })).filter(d => d.weight > 0)
    .sort((a, b) => b.weight - a.weight)
  const tiles: ReactNode[] = []
  function divide(rows: typeof items, x: number, y: number, w: number, h: number) {
    if (!rows.length) return
    if (rows.length === 1) {
      const i = rows[0].i
      tiles.push(<g key={i} {...mark(p, i, false)}>
        <rect x={x} y={y} width={w} height={h} fill={color} fillOpacity={.14 + .23 * (i % 4) / 3}
          stroke="currentColor" strokeOpacity={p.active === i ? 1 : .22} />
        {w > 48 && h > 32 && <text x={x + 8} y={y + 21} stroke="none">{short(p.labels[i], Math.floor((w - 16) / 10))}</text>}
        {w > 84 && h > 54 && <text x={x + 8} y={y + 42} stroke="none">{format(values[i])}</text>}
      </g>)
      return
    }
    const total = rows.reduce((sum, d) => sum + d.weight, 0)
    let a = rows[0].weight, k = 1
    while (k < rows.length - 1 && a + rows[k].weight / 2 < total / 2) a += rows[k++].weight
    const dx = w >= h ? w * (a / total) : 0, dy = w < h ? h * (a / total) : 0
    divide(rows.slice(0, k), x, y, w >= h ? dx : w, w < h ? dy : h)
    divide(rows.slice(k), x + dx, y + dy, w - dx, h - dy)
  }
  divide(items, 5, 5, 630, 290)
  return <g fill="currentColor" fontSize={14} className="fj-chart-seq">{tiles}</g>
}

function sankey(p: PlotProps) {
  const { color, values } = p.series[0]
  const max = magnitude(values)
  const links = p.labels.map((label, i) => ({ i, names: label.split('→').map(s => s.trim()), weight: values[i] / max }))
    .filter(d => d.weight > 0)
  const count = Math.max(...[0, 1].map(side => new Set(links.map(l => l.names[side])).size), 1)
  const gap = Math.min(12, 90 / count)
  const unit = (280 - (count - 1) * gap) / (links.reduce((sum, d) => sum + d.weight, 0) || 1)
  const nodes: ReactNode[] = []
  function layout(side: number) {
    const groups = new Map<string, typeof links>()
    const offsets: number[] = []
    for (const link of links) {
      const name = link.names[side]
      if (!groups.has(name)) groups.set(name, [])
      groups.get(name)!.push(link)
    }
    let y = 10 + (count - groups.size) * gap / 2
    for (const [name, flows] of groups) {
      const start = y
      for (const flow of flows) {
        offsets[flow.i] = y
        y += flow.weight * unit
      }
      nodes.push(<g key={side + name}>
        <rect x={side ? 494 : 136} y={start} width={10} height={y - start} fill={color} />
        {y - start + gap >= 16 && <text x={side ? 511 : 129} y={(start + y) / 2 + 5}
          textAnchor={side ? 'start' : 'end'}>{short(name, 15)}</text>}
      </g>)
      y += gap
    }
    return offsets
  }
  const left = layout(0), right = layout(1)
  return <g fill="currentColor" fontSize={14}>
    <g className="fj-chart-seq">{links.map(({ i, weight }) => {
      const a = left[i], b = right[i], h = weight * unit
      return <path key={i} fill={color} fillOpacity={p.active === i ? .85 : .35} {...mark(p, i, false)}
        d={`M146 ${a}C320 ${a} 320 ${b} 494 ${b}v${h}C320 ${b+h} 320 ${a+h} 146 ${a+h}Z`} />
    })}</g>
    {nodes}
  </g>
}

// Each label is a spoke and each series a closed outline. Every outline keeps
// one point per spoke, so a change of values eases the same path. The scale
// comes from the series passed in, so a fading copy keeps the scale it left with.
function radar(p: PlotProps) {
  const { labels, series, active, ghost, returning, select } = p
  const n = labels.length
  // Take the largest value across series before the fallback, so an all-zero series cannot set the scale.
  const max = series.reduce((m, s) => s.values.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0) || 1
  const cx = 320, cy = 150, radius = 118
  const angle = (i: number) => -Math.PI / 2 + 2 * Math.PI * i / n
  const at = (i: number, r: number) => [cx + r * Math.cos(angle(i)), cy + r * Math.sin(angle(i))]
  const outline = (values: readonly number[]) => values.map((v, i) => {
    const [x, y] = at(i, radius * Math.max(0, Math.min(1, v / max)))
    return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2)
  }).join('') + 'Z'
  const rings = [.25, .5, .75, 1]
  const shapes = series.map(({ name, color, values }) => (!ghost || ghost.includes(name)) &&
    <g key={name} className="fj-chart-seq" data-fj-return={returning?.includes(name) || undefined}>
      <path d={outline(values)} fill={color} fillOpacity={p.glow ? .18 : .12} stroke={color} strokeWidth={2.5}
        strokeLinejoin="round" filter={halo(p)} />
      {p.glow && <path className="fj-chart-core" d={outline(values)} fill="none" stroke="#fff" strokeWidth={1} strokeLinejoin="bevel"
        style={{'--fj-core': glowColor(color)} as CSSProperties} />}
    </g>)
  if (ghost) return <g className="fj-chart-ghost" pointerEvents="none">{shapes}</g>
  // Thin the labels on crowded charts, keeping the inspected spoke labelled.
  const stride = Math.ceil(n / 12)
  const half = Math.PI / n
  const edge = (a: number) => [cx + (radius + 44) * Math.cos(a), cy + (radius + 44) * Math.sin(a)].map(v => v.toFixed(2)).join(' ')
  return <g fill="currentColor" fontSize={13}>
    <g fill="none" stroke="currentColor">
      {rings.map(k => <path key={k} opacity={k === 1 ? .55 : .25}
        d={labels.map((_, i) => (i ? 'L' : 'M') + at(i, radius * k).map(v => v.toFixed(2)).join(' ')).join('') + 'Z'} />)}
      {labels.map((_, i) => { const [x, y] = at(i, radius)
        return <path key={i} d={`M${cx} ${cy}L${x.toFixed(2)} ${y.toFixed(2)}`} opacity={active === i ? .8 : .4}
          strokeWidth={active === i ? 1.5 : 1} strokeDasharray={active === i ? '4 4' : undefined} /> })}
    </g>
    {[.5, 1].map(k => <text key={k} x={cx + 5} y={cy - radius * k + 13} fontSize={12}>{format(max * k)}</text>)}
    {shapes}
    {labels.map((label, i) => {
      if (i % stride && active !== i) return null
      const [x, y] = at(i, radius + 14)
      const c = Math.cos(angle(i)), s = Math.sin(angle(i))
      return <text key={i} x={x} y={y + (s < -.5 ? -2 : s > .5 ? 12 : 5)} fontWeight={active === i ? 700 : 400}
        textAnchor={c > .3 ? 'start' : c < -.3 ? 'end' : 'middle'}>{short(label, 16)}</text>
    })}
    {active !== null && series.map(({ name, color, values }) => {
      const [x, y] = at(active, radius * Math.max(0, Math.min(1, values[active] / max)))
      return <circle key={name} cx={x} cy={y} r={5} fill={color} stroke="Canvas" strokeWidth={1.5} filter={halo(p)} />
    })}
    {labels.map((_, i) => <path key={i} fill="transparent" onPointerEnter={() => select(i)} onClick={() => select(i)}
      d={`M${cx} ${cy}L${edge(angle(i) - half)}L${edge(angle(i))}L${edge(angle(i) + half)}Z`} />)}
  </g>
}

export function advanced(p: PlotProps): ReactNode {
  switch (p.kind) {
    case 'radar': return radar(p)
    case 'scatter':
    case 'bubble': return dots(p)
    case 'waterfall': return waterfall(p)
    case 'funnel': return funnel(p)
    case 'treemap': return treemap(p)
    case 'sankey': return sankey(p)
    case 'gauge': {
      const { values: [value], color } = p.series[0]
      return <g fill="currentColor" textAnchor="middle" {...mark(p, 0, false)}>
        <g fill="none" strokeWidth={34}>
          <path d="M126 239A194 194 0 0 1 514 239" stroke="currentColor" opacity=".15" />
          <path d="M126 239A194 194 0 0 1 514 239" pathLength={100} stroke={color} strokeDasharray={`${value} 100`} className="fj-chart-sweep" filter={halo(p)} />
        </g>
        <text x={320} y={204} fontSize={44} fontWeight={600}>{format(value)}%</text>
        <text x={320} y={235} fontSize={16}>{short(p.labels[0], 30)}</text>
        <text x={126} y={266}>0%</text><text x={514} y={266}>100%</text>
      </g>
    }
    default: return null
  }
}

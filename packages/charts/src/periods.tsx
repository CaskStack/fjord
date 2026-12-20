import { useEffect, useId, useRef, useState } from 'react'
import type { ChartConfig } from './types.js'
import { Chart, type ChartProps } from './index.js'

export interface ChartPeriodStat {
  label: string
  value: string
  /** A short comparison such as "+12% on last month". */
  change?: string
}

export interface ChartPeriod {
  id: string
  label: string
  config: ChartConfig
  /** Headline figures for the period, shown above the chart and announced on change. */
  stats?: readonly ChartPeriodStat[]
}

export interface PeriodSwitcherProps extends Omit<ChartProps, 'config'> {
  /** Names the group of period choices. */
  label: string
  periods: readonly ChartPeriod[]
  /** The selected period id. Leave unset to let the switcher keep its own state. */
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
}

const ease = 'var(--fj-motion-ease,cubic-bezier(.23,1,.32,1))'
// The segments use the markup of the Fjord glass segmented control, so with
// Fjord CSS loaded they match it exactly. These rules sit in a sublayer of
// fjord, which the Fjord stylesheet always outranks, and only show without it.
const style = `@layer fjord{@layer periods{
[data-fjord-periods]{display:grid;gap:.75rem;min-width:0}
[data-fjord-periods] .fj-glass-choices{min-inline-size:0;padding:0;border:0;margin:0}
[data-fjord-periods] .fj-glass-choices>legend{padding:0;margin-block-end:.5rem;font-weight:600}
[data-fjord-periods] .fj-segments{display:inline-flex;flex-wrap:wrap;max-inline-size:100%;box-sizing:border-box;padding:.25rem;border-radius:1.75rem;background:color-mix(in srgb,currentColor 8%,transparent)}
[data-fjord-periods] .fj-segments label{position:relative;flex:1 1 auto;min-inline-size:0;cursor:pointer}
[data-fjord-periods] .fj-segments input{position:absolute;inset:0;margin:0;inline-size:100%;block-size:100%;opacity:0;cursor:inherit}
[data-fjord-periods] .fj-segments span{display:grid;place-items:center;text-align:center;box-sizing:border-box;min-block-size:36px;padding:.45rem .95rem;border-radius:1.5rem}
[data-fjord-periods] .fj-segments input:enabled:hover+span{box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 25%,transparent)}
[data-fjord-periods] .fj-segments input:checked+span{background:Canvas;color:CanvasText;font-weight:750;box-shadow:0 2px 7px #0003;text-decoration:underline;text-underline-offset:.23em}
[data-fjord-periods] .fj-segments input:focus-visible+span{outline:3px solid currentColor;outline-offset:2px}
@media(forced-colors:active),(prefers-contrast:more){[data-fjord-periods] .fj-segments input:checked+span{color:HighlightText;background:Highlight;box-shadow:none}}
}}
@layer fjord{@layer periods{
[data-fjord-periods] dl{display:flex;flex-wrap:wrap;gap:.5rem 1.75rem;margin:0}
[data-fjord-periods] dl div{min-width:0}
[data-fjord-periods] dt{font-size:.8rem;opacity:.8}
[data-fjord-periods] dd{margin:0;font-size:1.5rem;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
[data-fjord-periods] dd small{margin-inline-start:.45rem;font-size:.8rem;font-weight:500;letter-spacing:0;color:var(--fj-primary,inherit)}
[data-fjord-periods] .fj-periods-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(prefers-reduced-motion:no-preference){@scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]){
[data-fjord-periods] .fj-segments span{transition:background-color var(--fj-motion-time,.2s) ${ease},box-shadow var(--fj-motion-time,.2s) ${ease},color var(--fj-motion-time,.2s) ${ease}}
[data-fjord-periods] dd{animation:fj-periods-in var(--fj-motion-time,.2s) ${ease}}
}}
}}
@keyframes fj-periods-in{from{opacity:.4;transform:translateY(2px)}}`

const say = (period: ChartPeriod) =>
  [period.label + ' selected.', ...(period.stats ?? []).map(s => s.label + ' ' + s.value + (s.change ? ', ' + s.change : '') + '.')].join(' ')

/** Switches one chart between periods. Charts of the same kind ease between datasets. */
export function PeriodSwitcher({label, periods, value, defaultValue, onChange, ...chart}: PeriodSwitcherProps) {
  const name = useId()
  const [own, setOwn] = useState(defaultValue)
  // Announce a period only once it is shown after the person chose it, never on the first
  // render, and never when a controlling parent keeps the previous period.
  const [status, setStatus] = useState('')
  const asked = useRef<{from: string, to: string, earlier: Set<string>} | null>(null)
  const wanted = value ?? own
  // Ids identify periods, so only the first period with a given id is offered.
  const unique = periods.filter((p, i) => periods.findIndex(q => q.id === p.id) === i)
  const current = unique.find(p => p.id === wanted) ?? unique[0]
  // Clear an old live message even on a silent, parent-driven reset.
  useEffect(() => setStatus(''), [current?.id])
  useEffect(() => {
    const request = asked.current
    if (!request || current?.id === request.from) return
    if (current?.id === request.to) {
      asked.current = null
      setStatus(say(current))
    } else if (current && request.earlier.has(current.id)) {
      // A late commit of an earlier click: the latest request is still pending.
      request.earlier.delete(current.id)
      request.from = current.id
    } else {
      // A different committed selection supersedes the outstanding request.
      asked.current = null
    }
  }, [current])
  if (!current) return <div data-fjord-periods=""><style>{style}</style><p>No periods available.</p></div>
  function choose(period: ChartPeriod) {
    const earlier = asked.current?.from === current.id ? asked.current.earlier : new Set<string>()
    if (asked.current?.from === current.id) earlier.add(asked.current.to)
    earlier.delete(period.id)
    asked.current = {from: current.id, to: period.id, earlier}
    if (value === undefined) setOwn(period.id)
    onChange?.(period.id)
  }
  return <div data-fjord-periods="" data-fjord-period={current.id}>
    <style>{style}</style>
    <fieldset className="fj-glass-choices" data-fjord-material={chart.material}>
      <legend>{label}</legend>
      <div role="presentation" className="fj-liquid fj-liquid-group fj-segments">
        {unique.map(period => <label key={period.id}>
          <input type="radio" name={name} value={period.id} checked={period === current}
            onChange={() => choose(period)} />
          <span>{period.label}</span>
        </label>)}
      </div>
    </fieldset>
    {current.stats && current.stats.length > 0 && <dl>
      {current.stats.map((stat, i) => <div key={current.id + '-' + i}>
        <dt>{stat.label}</dt>
        <dd>{stat.value}{stat.change && <small>{stat.change}</small>}</dd>
      </div>)}
    </dl>}
    <p className="fj-periods-status" role="status">{status}</p>
    <Chart {...chart} config={current.config} />
  </div>
}

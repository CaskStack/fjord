import { useId, useState } from 'react'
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
const style = `
[data-fjord-periods]{display:grid;gap:.75rem;min-width:0}
[data-fjord-periods] fieldset{border:0;margin:0;padding:0;min-width:0}
[data-fjord-periods] legend{padding:0;margin-bottom:.4rem;font-size:.875rem;font-weight:650}
[data-fjord-periods] .fj-periods-track{display:inline-flex;flex-wrap:wrap;gap:2px;max-width:100%;box-sizing:border-box;padding:3px;border-radius:1.15rem;background:color-mix(in srgb,currentColor 8%,transparent)}
[data-fjord-periods] .fj-periods-track label{position:relative;display:inline-flex;align-items:center;min-height:32px;box-sizing:border-box;padding:.25rem .85rem;border-radius:1rem;font-size:.875rem;cursor:pointer;white-space:nowrap}
[data-fjord-periods] .fj-periods-track label:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
[data-fjord-periods] .fj-periods-track input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
[data-fjord-periods] .fj-periods-track label:has(:checked){background:var(--fj-surface,Canvas);color:var(--fj-text,CanvasText);font-weight:650;box-shadow:0 1px 3px #0002,0 0 0 1px color-mix(in srgb,currentColor 12%,transparent)}
[data-fjord-periods] .fj-periods-track label:has(:focus-visible){outline:2px solid currentColor;outline-offset:2px}
[data-fjord-periods] .fj-periods-track label:active{transform:scale(.97)}
[data-fjord-periods] dl{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin:0}
[data-fjord-periods] dl div{min-width:0}
[data-fjord-periods] dt{font-size:.8rem;opacity:.8}
[data-fjord-periods] dd{margin:0;font-size:1.35rem;font-weight:650;font-variant-numeric:tabular-nums}
[data-fjord-periods] dd small{margin-inline-start:.4rem;font-size:.8rem;font-weight:400}
[data-fjord-periods] .fj-periods-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(prefers-reduced-motion:no-preference){@scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]){
[data-fjord-periods] .fj-periods-track label{transition:background-color var(--fj-motion-time,.2s) ${ease},box-shadow var(--fj-motion-time,.2s) ${ease},transform 120ms ${ease}}
}}
@media(forced-colors:active){[data-fjord-periods] .fj-periods-track label:has(:checked){forced-color-adjust:none;background:Highlight;color:HighlightText}}`

const say = (period: ChartPeriod) =>
  [period.label + ' selected.', ...(period.stats ?? []).map(s => s.label + ' ' + s.value + (s.change ? ', ' + s.change : '') + '.')].join(' ')

/** Switches one chart between periods. Charts of the same kind ease between datasets. */
export function PeriodSwitcher({label, periods, value, defaultValue, onChange, ...chart}: PeriodSwitcherProps) {
  const name = useId()
  const [own, setOwn] = useState(defaultValue)
  // Announce choices the person makes, never the first render.
  const [status, setStatus] = useState('')
  const wanted = value ?? own
  const current = periods.find(p => p.id === wanted) ?? periods[0]
  if (!current) return <div data-fjord-periods=""><style>{style}</style><p>No periods available.</p></div>
  function choose(period: ChartPeriod) {
    if (value === undefined) setOwn(period.id)
    setStatus(say(period))
    onChange?.(period.id)
  }
  return <div data-fjord-periods="" data-fjord-period={current.id}>
    <style>{style}</style>
    <fieldset>
      <legend>{label}</legend>
      <div className="fj-periods-track">
        {periods.map(period => <label key={period.id}>
          <input type="radio" name={name} value={period.id} checked={period === current}
            onChange={() => choose(period)} />
          {period.label}
        </label>)}
      </div>
    </fieldset>
    {current.stats && current.stats.length > 0 && <dl>
      {current.stats.map(stat => <div key={stat.label}>
        <dt>{stat.label}</dt>
        <dd>{stat.value}{stat.change && <small>{stat.change}</small>}</dd>
      </div>)}
    </dl>}
    <p className="fj-periods-status" role="status">{status}</p>
    <Chart {...chart} config={current.config} />
  </div>
}

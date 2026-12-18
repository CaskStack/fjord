import { useEffect, useId, useRef, useState } from 'react'
import { GlassDropdown, type GlassDropdownProps } from './overlays.js'
import { GlassButton, GlassSlider } from './liquid.js'
import type { MaterialProps } from './material.js'
import { useOverdrag } from './feel.js'

type Bounds = MaterialProps & {
  label: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}
export type SliderProps = Bounds & {
  name?: string
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
}
export type StepperProps = SliderProps
type Pair = [number, number]
export type RangeSliderProps = Bounds & {
  names?: readonly [string, string]
  value?: Readonly<Pair>
  defaultValue?: Readonly<Pair>
  onChange?: (values: Pair) => void
}

function scale({min = 0, max = 100, step = 1}: Bounds) {
  if (!Number.isFinite(min)) min = 0
  if (!Number.isFinite(max) || max < min) max = min
  if (!Number.isFinite(step) || step <= 0) step = 1
  // Place both ends on the same step lattice, including decimal steps.
  const at = (i: number) => Number((min + i * step).toPrecision(14))
  const count = Math.floor(Number(((max - min) / step).toPrecision(14)))
  const snap = (n: number) => at(Math.max(0, Math.min(count,
    Math.round(((Number.isFinite(n) ? n : min) - min) / step))))
  return {min, max: at(count), step, snap}
}

function useNumberField<T>(value: T | undefined, initial: T, onChange?: (value:T) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const [local, setLocal] = useState(initial)
  const [draft, setDraft] = useState<string>()
  useEffect(() => {
    const form = ref.current?.form
    function reset(e: Event) {
      queueMicrotask(() => {
        if (!e.defaultPrevented) {
          setLocal(initial)
          setDraft(undefined)
        }
      })
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [initial])
  function update(next:T) {
    setDraft(undefined)
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  return {ref, current:value ?? local, update, draft, setDraft}
}

export function Slider(props: SliderProps) {
  const {label, name, disabled, material, value, defaultValue, onChange} = props
  const {min, max, step, snap} = scale(props)
  const field = useNumberField(value, defaultValue ?? (min + max) / 2, onChange)
  const number = snap(field.current)
  useOverdrag(field.ref)
  return <label className="fj-field" data-fjord-material={material}>
    <span>{label} <span aria-hidden="true">{number}</span></span>
    <GlassSlider ref={field.ref} name={name} min={min} max={max} step={step}
      value={number} disabled={disabled} onChange={e=>field.update(e.currentTarget.valueAsNumber)} />
  </label>
}

export function RangeSlider(props: RangeSliderProps) {
  const {label, names, disabled, material, value, defaultValue, onChange} = props
  const {min, max, step, snap} = scale(props)
  const field = useNumberField<Readonly<Pair>>(value, defaultValue ?? [min,max], pair=>onChange?.([...pair]))
  const low = snap(field.current[0])
  const high = Math.max(low, snap(field.current[1]))
  const percent = (n:number) => (n-min) / (max-min || 1) * 100 + '%'
  const track = useRef<HTMLDivElement>(null)
  const upper = useRef<HTMLInputElement>(null)
  const drag = useRef<'low' | 'high' | null>(null)
  useOverdrag(track, true)
  function seek(x: number) {
    const el = track.current!
    const box = el.getBoundingClientRect()
    const fraction = (x - box.left) / (box.width || 1)
    const n = min + (max-min) * (getComputedStyle(el).direction === 'rtl' ? 1-fraction : fraction)
    if (!drag.current) {
      drag.current = n < (low + high)/2 ? 'low' : 'high'
      ;(drag.current === 'low' ? field.ref : upper).current?.focus({preventScroll:true})
    }
    if (drag.current === 'low') field.update([Math.min(snap(n),high),high])
    else field.update([low,Math.max(snap(n),low)])
  }
  return <div className="fj-field" role="group" aria-label={label} data-fjord-material={material}>
    <span aria-hidden="true">{label} {low} – {high}</span>
    <div className="fj-liquid fj-interval" data-disabled={disabled || undefined}
      onPointerDown={e=>{
        if (disabled || !e.isPrimary || e.button !== 0 || e.target !== e.currentTarget ||
          field.ref.current?.matches(':disabled')) return
        // Keep focus on the chosen thumb when the rail takes pointer capture.
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        seek(e.clientX)
      }}
      onPointerMove={e=>{if (!disabled && e.currentTarget.hasPointerCapture(e.pointerId)) seek(e.clientX)}}
      onLostPointerCapture={()=>{drag.current = null}}>
      <div ref={track}>
        <span style={{insetInlineStart:percent(low),inlineSize:percent(min+high-low)}} />
        <input ref={field.ref} type="range" aria-label={label+' minimum'} name={names?.[0]}
          min={min} max={high} step={step} disabled={disabled} value={low}
          style={{inlineSize:'calc('+percent(high)+' + 24px)', zIndex:low===max?1:undefined}}
          onChange={e=>field.update([e.currentTarget.valueAsNumber,high])}/>
        <input ref={upper} type="range" aria-label={label+' maximum'} name={names?.[1]}
          min={low} max={max} step={step} disabled={disabled} value={high}
          style={{inlineSize:'calc('+percent(min+max-low)+' + 24px)'}}
          onChange={e=>field.update([low,e.currentTarget.valueAsNumber])}/>
      </div>
    </div>
  </div>
}

export function Stepper(props: StepperProps) {
  const id = useId()
  const {label, name, disabled, material, value, defaultValue, onChange} = props
  const {min, max, step, snap} = scale(props)
  const field = useNumberField(value, defaultValue ?? min, onChange)
  const number = snap(field.current)
  function adjust(delta:number) {
    field.update(snap(number + delta*step))
  }
  return <div className="fj-field" data-fjord-material={material}>
    <label htmlFor={id}>{label}</label>
    <div className="fj-stepper">
      <GlassButton disabled={disabled || number<=min}
        aria-label={'Decrease '+label} onClick={()=>adjust(-1)}>−</GlassButton>
      <input id={id} ref={field.ref} type="number" name={name} min={min} max={max} step={step}
        disabled={disabled} value={field.draft ?? number} className="fj-input" required
        onChange={e=>{
          const input = e.currentTarget
          if (!input.validity.valid) field.setDraft(input.value)
          else field.update(input.valueAsNumber)
        }}
        onBlur={e=>{
          const n = e.currentTarget.valueAsNumber
          if (field.draft !== undefined && Number.isFinite(n)) field.update(snap(n))
          else field.setDraft(undefined)
        }}/>
      <GlassButton disabled={disabled || number>=max}
        aria-label={'Increase '+label} onClick={()=>adjust(1)}>+</GlassButton>
    </div>
  </div>
}

export type SplitButtonProps = GlassDropdownProps & {
  onClick: () => void
  menuLabel?: string
  disabled?: boolean
}
export function SplitButton({label, menuLabel = 'More', items, onClick, disabled, material}:SplitButtonProps) {
  return <div className="fj-split-button" role="group" aria-label={label} data-fjord-material={material}>
    <button type="button" className="fj-button" disabled={disabled} onClick={onClick}>{label}</button>
    <GlassDropdown label={menuLabel} items={disabled ? [] : items}/>
  </div>
}

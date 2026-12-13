import type { MaterialProps } from './material.js'
import { useEffect, useId, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { Field, Label } from './controls.js'

type PickerInfo = MaterialProps & {
  label: ReactNode
  description?: string
  error?: string
}

type PickerProps = PickerInfo & Omit<ComponentPropsWithRef<'input'>,
  'type' | 'children' | 'value' | 'defaultValue' | 'min' | 'max'> & {
  value?: string
  defaultValue?: string
  min?: string
  max?: string
}

export type DatePickerProps = PickerProps
export type TimePickerProps = PickerProps

function Picker({ material, label, description, error, className, id, ...input }: PickerProps & { type: 'date' | 'time' }) {
  const generated = useId()
  const key = id ?? generated
  const described = [input['aria-describedby'], description && key + '-help', error && key + '-error']
    .filter(Boolean).join(' ')
  return <Field className="fj-picker" material={material}>
    <Label htmlFor={key}>{label}</Label>
    {description && <span id={key + '-help'}>{description}</span>}
    <input {...input} id={key} className={['fj-input', className].filter(Boolean).join(' ')}
      aria-describedby={described || undefined} aria-invalid={error ? true : input['aria-invalid']} />
    {error && <span role="alert" id={key + '-error'}>{error}</span>}
  </Field>
}

/** Native calendar date, expressed as YYYY-MM-DD without a time zone. */
export function DatePicker(props: DatePickerProps) {
  return <Picker {...props} type="date" />
}

/** Native wall-clock time. The HTML step is in seconds. */
export function TimePicker(props: TimePickerProps) {
  return <Picker {...props} type="time" />
}

export type DateRange = { start: string; end: string }
export type DateRangePickerProps = PickerInfo & {
  id?: string
  className?: string
  startName?: string
  endName?: string
  startLabel?: ReactNode
  endLabel?: ReactNode
  value?: DateRange
  defaultValue?: DateRange
  onChange?: (dates: DateRange) => void
  min?: string
  max?: string
  step?: number | 'any'
  required?: boolean
  disabled?: boolean
}

const empty = { start: '', end: '' }

/** The range includes both endpoints. Keep invalid edits visible so either date can be corrected. */
export function DateRangePicker({
  material, label, description, error, id, className,
  startName = 'start', endName = 'end', startLabel = 'Start date', endLabel = 'End date',
  value, defaultValue = empty, onChange, min, max, step, required, disabled,
}: DateRangePickerProps) {
  const generated = useId()
  const key = id ?? generated
  const start = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(defaultValue)
  const dates = value ?? draft
  // ISO date strings sort chronologically. Never convert through a local Date.
  const reversed = dates.start && dates.end && dates.end < dates.start
  const message = error || (reversed ? 'End date must be on or after the start date.' : undefined)
  const described = [description && key + '-help', message && key + '-error'].filter(Boolean).join(' ')
  const lowerBound = dates.start && (!min || dates.start > min) && (!max || dates.start <= max)
    ? dates.start : min

  useEffect(() => {
    const form = start.current?.form
    if (!form || value !== undefined) return
    // Native form reset changes the inputs without dispatching change events.
    const reset = () => queueMicrotask(() => {
      if (start.current && end.current) setDraft({ start: start.current.value, end: end.current.value })
    })
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [value])

  function update() {
    if (!start.current || !end.current) return
    const next = { start: start.current.value, end: end.current.value }
    if (value === undefined) setDraft(next)
    onChange?.(next)
  }

  const shared = { max, step, required, disabled, onChange: update, 'aria-describedby': described || undefined }
  return <fieldset data-fjord-material={material} id={key} className={['fj-date-range', className].filter(Boolean).join(' ')} disabled={disabled}>
    <legend>{label}</legend>
    {description && <span id={key + '-help'}>{description}</span>}
    <div className="fj-date-pair">
      <DatePicker {...shared} ref={start} min={min} name={startName} label={startLabel}
        id={key + '-start'} aria-invalid={error ? true : undefined}
        value={value?.start} defaultValue={value === undefined ? defaultValue.start : undefined} />
      <DatePicker {...shared} ref={end} min={lowerBound} name={endName} label={endLabel}
        id={key + '-end'} aria-invalid={message ? true : undefined}
        value={value?.end} defaultValue={value === undefined ? defaultValue.end : undefined} />
    </div>
    {message && <span role="alert" id={key + '-error'}>{message}</span>}
  </fieldset>
}

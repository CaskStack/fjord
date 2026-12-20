import {useEffect, useId, useRef, useState, type FormEvent} from 'react'

/** Checkbox values are "true" when checked and "" otherwise. */
export type FormValues = Readonly<Record<string,string>>
/** Use a field name for inline errors or _form for a general message. */
export type FormErrors = Record<string,string>
type Result<T> = T | Promise<T>

export type FormField = {
  name: string
  label: string
  required?: boolean
  description?: string
  when?: (values: FormValues) => boolean
  validate?: (value: string, values: FormValues, signal: AbortSignal) => Result<string | undefined>
} & (
  | {type: 'select', options: readonly {label:string, value:string}[]}
  | {type?: 'text' | 'email' | 'date' | 'tel' | 'textarea' | 'checkbox'}
)

export interface FormStep {
  title: string
  fields: readonly FormField[]
}

export interface SmartFormProps {
  label: string
  steps: readonly FormStep[]
  initialValues?: FormValues
  material?: 'crystal' | 'glass' | 'frosted' | 'elevated' | 'solid'
  submitLabel?: string
  onSubmit: (values: FormValues, signal: AbortSignal) => Result<void | FormErrors>
}

// A native date input shows an invalid value as empty, so the draft starts empty
// too: what is submitted matches what is shown, and required fields still ask.
function validDate(value: string) {
  if (!/^\d{4,}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  // The native date control in Chromium ends at the last ECMAScript day.
  if (year > 275760 || (year === 275760 && (month > 9 || (month === 9 && day > 13)))) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return Number.isFinite(year) && year > 0 && day > 0 && day <= days[month - 1]
}

async function check(field: FormField, values: FormValues, signal: AbortSignal) {
  const value = values[field.name]
  if (field.required && !value.trim()) return 'This field is required.'
  if (value && field.type === 'date' && !validDate(value)) return 'Enter a valid date.'
  if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+$/.test(value)) return 'Enter an email address.'
  if (value && field.type === 'select' && !field.options.some(o => o.value === value)) return 'Select an available option.'
  try {
    return await field.validate?.(value, values, signal)
  } catch {
    return 'Could not validate this field. Try again.'
  }
}

/** Use a new React key when replacing the form schema or the edited record.
 * Predicates see the draft. Validators and submit handlers see visible fields only. */
export function SmartForm({label, steps, initialValues, material, submitLabel = 'Submit', onSubmit}: SmartFormProps) {
  const id = useId()
  const fields = steps.flatMap((step,page) => step.fields.map(field => ({field,page})))
  const [draft,setDraft] = useState(() => Object.fromEntries(fields.map(({field}) => {
    const value = initialValues && Object.hasOwn(initialValues,field.name) ? initialValues[field.name] : ''
    if (field.type === 'checkbox') return [field.name, value === 'true' ? value : '']
    return [field.name, field.type === 'date' && value && !validDate(value) ? '' : value]
  })))
  const [page,setPage] = useState(0)
  const [errors,setErrors] = useState(new Map<string,string>())
  const [phase,setPhase] = useState<'idle'|'checking'|'sending'>('idle')
  const [focus,setFocus] = useState<{target:string}>()
  const form = useRef<HTMLFormElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (focus) form.current?.ownerDocument.getElementById(focus.target)?.focus()
  },[focus])

  if (!steps.length || fields.some(({field}) => !field.name || field.name === '_form') ||
      new Set(fields.map(({field}) => field.name)).size !== fields.length) {
    throw new Error('SmartForm requires steps and unique field names. The name _form is reserved.')
  }
  const visible = fields.filter(({field}) => !field.when || field.when(draft))
  const last = page === steps.length - 1
  const sending = phase === 'sending'
  const heading = id + '-step'
  const fieldId = (name:string) => id + '-control-' + fields.findIndex(({field}) => field.name === name)

  function cancelCheck() {
    request.current?.abort()
    request.current = null
    setPhase('idle')
  }

  function change(name:string, value:string) {
    cancelCheck()
    setDraft({...draft,[name]:value})
    setErrors(previous => {
      const next = new Map(previous)
      next.delete(name)
      next.delete('_form')
      return next
    })
  }

  function move(next:number, target = heading) {
    cancelCheck()
    setPage(next)
    setFocus({target})
  }

  async function advance(e:FormEvent) {
    e.preventDefault()
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    const {signal} = controller
    setPhase('checking')
    const values = Object.fromEntries(visible.map(({field}) => [field.name,draft[field.name]]))
    const checking = visible.filter(item => last || item.page === page)
    const messages = await Promise.all(checking.map(({field}) => check(field,values,signal)))
    if (signal.aborted) return
    const issues = new Map<string,string>()
    messages.forEach((message,i) => {
      if (message) issues.set(checking[i].field.name,message)
    })
    if (!issues.size && !last) {
      setErrors(new Map())
      move(page+1)
      return
    }
    if (!issues.size) {
      setPhase('sending')
      try {
        const response = await onSubmit(values,signal)
        if (response) {
          for (const [name,message] of Object.entries(response)) {
            if (message) issues.set(visible.some(v => v.field.name === name) ? name : '_form',message)
          }
        }
      } catch {
        issues.set('_form','Could not submit the form. Try again.')
      }
    }
    if (signal.aborted) return
    request.current = null
    setPhase('idle')
    setErrors(issues)
    if (issues.size) {
      const first = visible.find(({field}) => issues.has(field.name))
      if (first) setPage(first.page)
      setFocus({target:id+'-summary'})
    }
  }

  const invalid = visible.filter(({field}) => errors.has(field.name))
  return <form ref={form} className="fj-card" data-fjord-material={material} aria-label={label}
    noValidate onSubmit={advance} style={{display:'grid',gap:'1rem',minWidth:0,overflowWrap:'anywhere'}}>
    <div id={heading} tabIndex={-1} role="heading" aria-level={3}>
      {steps.length > 1 && <small>Step {page+1} of {steps.length} · </small>}
      <strong>{steps[page].title}</strong>
    </div>
    {(invalid.length > 0 || errors.has('_form')) &&
      <div id={id+'-summary'} tabIndex={-1} role="alert">
        {errors.get('_form')}
        {invalid.length > 0 && <>
          <strong>Review the highlighted fields</strong>
          <ul>{invalid.map(({field,page:target}) =>
            <li key={field.name}><button type="button" className="fj-button" data-variant="secondary"
              disabled={sending} onClick={()=>move(target,fieldId(field.name))}>
              {field.label} — {errors.get(field.name)}
            </button></li>)}</ul>
        </>}
      </div>}
    {visible.filter(item => item.page === page).map(({field}) => {
      const {name, label, required, description, type} = field
      const input = fieldId(name)
      const error = errors.get(name)
      const control = {
        name, id:input, required, disabled:sending, value:draft[name],
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [description && input+'-hint',error && input+'-error'].filter(Boolean).join(' ') || undefined,
      }
      return <div className="fj-field" key={name} style={{minWidth:0}}>
        <label className="fj-label" htmlFor={input}>
          {type === 'checkbox' && <input {...control} type="checkbox" value="true" checked={draft[name]==='true'}
            onChange={e=>change(name,e.target.checked?'true':'')}/>}
          {label}{required && <span aria-hidden="true"> *</span>}
        </label>
        {description && <small id={input+'-hint'}>{description}</small>}
        {type === 'select' ? <select {...control} className="fj-input" onChange={e=>change(name,e.target.value)}>
          <option value="">Choose an option</option>
          {field.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
        </select> : type === 'textarea' ? <textarea {...control} className="fj-input" rows={3} onChange={e=>change(name,e.target.value)}/>
          : type !== 'checkbox' && <input {...control} className="fj-input" type={type ?? 'text'} onChange={e=>change(name,e.target.value)}/>}
        {error && <span id={input+'-error'}>{error}</span>}
      </div>
    })}
    <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'.75rem'}}>
      {page > 0 && <button type="button" key="back" className="fj-button" data-variant="secondary"
        disabled={sending} onClick={()=>move(page-1)}>Back</button>}
      <button type="submit" key="next" className="fj-button" disabled={phase!=='idle'}>{last ? submitLabel : 'Continue'}</button>
      <span role="status">{sending ? 'Submitting…' : phase === 'checking' ? 'Checking…' : ''}</span>
    </div>
  </form>
}

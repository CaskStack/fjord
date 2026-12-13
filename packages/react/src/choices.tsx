import type { MaterialProps } from './material.js'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

/** Values must be unique, nonempty strings. The empty string clears Autocomplete. */
export type ChoiceOption = { value: string; label: string; disabled?: boolean }
type Common = MaterialProps & {
  options: readonly ChoiceOption[]
  label: string
  id?: string
  name?: string
  className?: string
  placeholder?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
}
export type AutocompleteProps = Common & {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
}
export type MultiSelectProps = Common & {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (values: string[]) => void
}

export function Autocomplete(props: AutocompleteProps) {
  return <Choices {...props} multiple={false} />
}

export function MultiSelect(props: MultiSelectProps) {
  return <Choices {...props} multiple />
}

type Props = (AutocompleteProps & { multiple: false }) | (MultiSelectProps & { multiple: true })
function values(value: string | readonly string[] | undefined) {
  return typeof value === 'string' ? [value] : value ?? []
}

function Choices(props: Props) {
  const { options, label, multiple, disabled, required, error, description } = props
  const generated = useId()
  const id = props.id ?? generated
  const listId = id + '-options'
  const input = useRef<HTMLInputElement>(null)
  const [local, setLocal] = useState(() => values(props.defaultValue))
  const [query, setQuery] = useState<string | null>(null)
  const [cursor, setCursor] = useState<string>()
  const [open, setOpen] = useState(false)
  const expanded = open && !disabled
  const available = new Map(options.filter(o => o.value && !o.disabled).map(o => [o.value, o]))
  const selected = [...new Set(values(props.value ?? local))].filter(value => available.has(value))
  const text = (query ?? '').trim().toLowerCase()
  const matches = options.filter(o => o.label.toLowerCase().includes(text))
  const enabled = matches.filter(o => available.has(o.value))
  const active = enabled.find(o => o.value === cursor) ?? enabled[0]
  const optionId = (index: number) => listId + '-' + index
  const activeId = expanded && active ? optionId(matches.indexOf(active)) : undefined
  const described = [description && id + '-help', error && id + '-error'].filter(Boolean).join(' ')

  function close() {
    setOpen(false)
    setCursor(undefined)
    setQuery(null)
  }

  useEffect(() => {
    const form = input.current?.form
    if (!form) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented || !input.current) return
        close()
        if (props.value === undefined) setLocal(values(props.defaultValue))
      })
    }
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [props.defaultValue, props.value])

  useEffect(() => {
    if (disabled) close()
  }, [disabled])
  useEffect(() => {
    // A typed search term is never a submitted choice.
    input.current?.setCustomValidity(required && !selected.length ? 'Choose an option.' : '')
  }, [required, selected.length])
  useEffect(() => {
    if (activeId) input.current?.ownerDocument.getElementById(activeId)?.scrollIntoView?.({block:'nearest'})
  }, [activeId])

  function change(next: string[]) {
    if (disabled) return
    if (props.value === undefined) setLocal(next)
    if (props.multiple) props.onChange?.(next)
    else props.onChange?.(next[0] ?? '')
    close()
    input.current?.focus({preventScroll:true})
  }

  function choose(option: ChoiceOption) {
    if (!available.has(option.value)) return
    const remove = selected.includes(option.value)
    change(!multiple ? [option.value] : remove
      ? selected.filter(v => v !== option.value) : [...selected, option.value])
    if (multiple) setOpen(true)
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key
    if (key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (key === 'Enter' && expanded) {
      event.preventDefault()
      if (active) choose(active)
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const n = enabled.length
      if (!n) return
      const direction = key === 'ArrowDown' ? 1 : -1
      const index = expanded && active ? enabled.indexOf(active) : direction === 1 ? -1 : 0
      setCursor(enabled[(index + direction + n) % n].value)
    } else if (expanded && (key === 'Home' || key === 'End') && !query) {
      event.preventDefault()
      setCursor(enabled[key === 'Home' ? 0 : enabled.length - 1]?.value)
    } else if (key === 'Backspace' && multiple && !query && selected.length) {
      event.preventDefault()
      change(selected.slice(0, -1))
    }
  }

  return <div data-fjord-material={props.material} className={['fj-field fj-choices', props.className].filter(Boolean).join(' ')}>
    <label className="fj-label" htmlFor={id}>{label}</label>
    {description && <span id={id + '-help'}>{description}</span>}
    {multiple && selected.length > 0 && <div className="fj-tokens">
      {selected.map(v => <button type="button" key={v} disabled={disabled}
        aria-label={'Remove ' + available.get(v)!.label}
        onClick={() => change(selected.filter(value => value !== v))}>
        {available.get(v)!.label} <span aria-hidden="true">×</span>
      </button>)}
    </div>}
    <div className="fj-choice-box">
      <input ref={input} id={id} role="combobox" className="fj-input" autoComplete="off"
        aria-expanded={expanded} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={activeId} aria-describedby={described || undefined}
        aria-required={required} aria-invalid={error ? true : undefined}
        placeholder={props.placeholder ?? 'Search options…'} disabled={disabled}
        value={query ?? (!multiple && selected.length ? available.get(selected[0])!.label : '')}
        onFocus={event => event.target.select()}
        onBlur={close} onClick={() => { setOpen(true); if (!query) input.current?.select() }}
        onKeyDown={keyDown}
        onChange={event => { setQuery(event.target.value); setCursor(undefined); setOpen(true) }} />
      {selected.length > 0 && <button type="button" className="fj-choice-clear" disabled={disabled}
        onClick={() => change([])} aria-label={'Clear ' + label}>×</button>}
      <div className="fj-choice-popup" hidden={!expanded}>
        <div role="listbox" id={listId} aria-label={label} aria-multiselectable={multiple || undefined}>
          {matches.map((option, i) => <div role="option" key={option.value} id={optionId(i)}
            aria-disabled={!available.has(option.value)} aria-selected={selected.includes(option.value)}
            data-active={option === active}
            onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
            {option.label}
            {selected.includes(option.value) && <span aria-hidden="true">✓</span>}
          </div>)}
        </div>
        {!matches.length && <div className="fj-no-options">No matching options</div>}
      </div>
    </div>
    {error && <span role="alert" id={id + '-error'}>{error}</span>}
    <span role="status" className="fj-choice-status">
      {expanded && !matches.length ? 'No matching options' : multiple ? selected.length + ' selected' : ''}
    </span>
    {props.name && selected.map(v => <input key={v} type="hidden" name={props.name} value={v} disabled={disabled} />)}
  </div>
}

import type { MaterialProps } from './material.js';
import { useId } from 'react'
import { GlassBadge, GlassButtonGroup } from './liquid.js'

export type GlassChoiceProps = MaterialProps & {
  label: string
  /** Supply a unique value for each option. */
  options: readonly { value: string; label: string; disabled?: boolean }[]
  /** Omit to generate a group name. Set explicitly for predictable form keys. */
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  className?: string
}

function GlassChoices({
  material, label, options, name, value, defaultValue, onChange, required, disabled, className, segmented,
}: GlassChoiceProps & { segmented: boolean }) {
  const id = useId()
  const choices = options.map(option => {
    const radio = <input type="radio" name={name || id} value={option.value}
      disabled={option.disabled} required={required}
      checked={value === undefined ? undefined : value === option.value}
      defaultChecked={value === undefined ? defaultValue === option.value : undefined}
      onChange={event => onChange?.(event.currentTarget.value)} />
    return <label key={option.value}>
      {segmented ? <>{radio}<span>{option.label}</span></> :
        <GlassBadge>{radio}<span>{option.label}</span></GlassBadge>}
    </label>
  })
  return <fieldset data-fjord-material={material} className={['fj-glass-choices', className].filter(Boolean).join(' ')} disabled={disabled}>
    <legend>{label}</legend>
    {segmented ? <GlassButtonGroup role="presentation" className="fj-segments">{choices}</GlassButtonGroup> :
      <div className="fj-glass-radios">{choices}</div>}
  </fieldset>
}

export function GlassSegmentedControl(props: GlassChoiceProps) {
  return <GlassChoices {...props} segmented />
}

export function GlassRadioGroup(props: GlassChoiceProps) {
  return <GlassChoices {...props} segmented={false} />
}

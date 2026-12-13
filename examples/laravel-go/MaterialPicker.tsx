import { GlassSelect, type FjordMaterial } from '@caskstack/fjord-react'

const materials: FjordMaterial[] = ['crystal', 'glass', 'frosted', 'elevated', 'solid']

type MaterialPickerProps = {
  value: FjordMaterial
  onChange: (value: FjordMaterial) => void
}

export function MaterialPicker({ value, onChange }: MaterialPickerProps) {
  return <div className="fj-field">
    <label htmlFor="material">Material</label>
    <GlassSelect id="material" value={value} onChange={e => onChange(e.currentTarget.value as FjordMaterial)}>
      {materials.map(name => <option key={name} value={name}>{name[0].toUpperCase() + name.slice(1)}</option>)}
    </GlassSelect>
  </div>
}

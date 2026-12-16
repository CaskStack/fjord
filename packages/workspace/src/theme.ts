/** A single scoped theme. The exported CSS uses only validated Fjord properties. */
const palette = {
  bg: ['#f1f6f9','#09121e','#ffffff'],
  surface: ['#ffffff','#132333','#ffffff'],
  text: ['#11273c','#edf7ff','#000000'],
  muted: ['#435871','#adbed2','#292929'],
  line: ['#d4dfe9','#314258','#000000'],
  border: ['#677d90','#8399b1','#000000'],
  primary: ['#006751','#63efc6','#003955'],
  'on-primary': ['#ffffff','#062c26','#ffffff'],
  danger: ['#b4233c','#ff9da8','#850012'],
  focus: ['#324cb7','#97bfff','#5a009c'],
}
const presets = ['light','dark','contrast'] as const
const materials = ['crystal','glass','frosted','elevated','solid'] as const
const motions = ['liquid','soft','spring','reduced','none'] as const
type Preset = typeof presets[number]
type Colors = Record<keyof typeof palette, string>
export interface FjordTheme {
  version: 1
  name: string
  preset: Preset
  material: typeof materials[number]
  motion: typeof motions[number]
  colors: Colors
  /** All dimensions use CSS pixels. */
  radius: number
  space: number
  blur: number
}

export function createTheme(preset: Preset = 'light'): FjordTheme {
  const index = presets.indexOf(preset)
  if (index < 0) throw new Error('Unknown preset.')
  return {
    version: 1, name: 'fjord', preset,
    material: preset === 'contrast' ? 'solid' : 'glass',
    motion: 'liquid', radius: 12, space: 4, blur: 6,
    colors: Object.fromEntries(Object.entries(palette).map(([key,values]) => [key,values[index]])) as Colors,
  }
}

function color(value: unknown): number {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error('Colors must use six hexadecimal digits after #.')
  }
  const linear = (start: number) => {
    const c = parseInt(value.slice(start,start+2),16) / 255
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
  }
  return .2126 * linear(1) + .7152 * linear(3) + .0722 * linear(5)
}

/** WCAG contrast of two opaque sRGB colors. */
export function contrastRatio(a: string, b: string): number {
  const x = color(a), y = color(b)
  return (Math.max(x,y) + .05) / (Math.min(x,y) + .05)
}

function fields(value: unknown, shape: object) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(shape).length !== Object.keys(value).length ||
      Object.keys(shape).some(key => !Object.hasOwn(value,key))) {
    throw new Error('Unexpected or missing theme fields.')
  }
}

function validate(t: FjordTheme) {
  fields(t,createTheme())
  fields(t.colors,palette)
  if (typeof t.name !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(t.name))
    throw new Error('Use a lowercase theme name of up to 40 letters, digits and hyphens, starting with a letter.')
  if (t.version !== 1 || !presets.includes(t.preset) || !materials.includes(t.material) || !motions.includes(t.motion))
    throw new Error('Unknown version, preset, material or motion.')
  if (t.preset === "contrast" && t.material !== "solid") throw new Error("Contrast requires the solid material.")
  for (const [v,min,max] of [[t.radius,0,32],[t.space,2,8],[t.blur,0,32]]) {
    if (!Number.isInteger(v) || v < min || v > max) throw new Error('Invalid theme dimension.')
  }
  for (const key of Object.keys(palette) as (keyof Colors)[]) color(t.colors[key])
}

export function themeAttributes(t: FjordTheme) {
  validate(t)
  return {
    'data-fjord-theme':t.name,
    'data-fjord-preset':t.preset,
    'data-fjord-material':t.preset === 'contrast' ? 'solid' : t.material,
    'data-fjord-motion':t.motion,
  }
}

export function themeVariables(t: FjordTheme): Record<string,string> {
  validate(t)
  const vars: Record<string,string> = {}
  for (const key of Object.keys(palette) as (keyof Colors)[]) vars['--fj-'+key] = t.colors[key]
  vars['--fj-radius'] = t.radius+'px'
  vars['--fj-glass-radius'] = t.radius+'px'
  vars['--fj-space'] = t.space+'px'
  vars['--fj-material-blur'] = t.blur+'px'
  return vars
}

export function themeCSS(t: FjordTheme): string {
  const selector = Object.entries(themeAttributes(t)).map(([k,v])=>'['+k+'="'+v+'"]').join('')
  const rules = Object.entries(themeVariables(t)).map(([k,v])=>'  '+k+': '+v+';')
  return selector+' {\n'+rules.join('\n')+'\n}\n'
}

/** Accept a v1 JSON document or exactly the scoped CSS produced by themeCSS.
 * Never insert imported stylesheets directly into a document. */
export function parseTheme(input: string): FjordTheme {
  if (typeof input !== 'string' || input.length > 16384) throw new Error('Expected a theme under 16 KiB.')
  const source = input.trim()
  if (source.startsWith('{')) {
    const t = JSON.parse(source)
    validate(t)
    return t
  }
  const match = /^\[data-fjord-theme="([a-z0-9-]+)"\]\[data-fjord-preset="([a-z]+)"\]\[data-fjord-material="([a-z]+)"\]\[data-fjord-motion="([a-z]+)"\] /.exec(source)
  if (!match) throw new Error('Paste a Fjord theme JSON or CSS export.')
  const [,name,preset,material,motion] = match
  const rules = new Map(Array.from(source.matchAll(/--fj-([a-z-]+): ([^;]+);/g), m => [m[1],m[2]]))
  const px = (key: string) => Number(rules.get(key)?.replace(/px$/,''))
  const t = {version:1,name,preset,material,motion,radius:px('radius'),space:px('space'),blur:px('material-blur'),
    colors:Object.fromEntries(Object.keys(palette).map(key=>[key,rules.get(key)]))} as FjordTheme
  if (themeCSS(t).trim() !== source.replaceAll('\r\n','\n')) throw new Error('Use an unmodified Fjord CSS export.')
  return t
}

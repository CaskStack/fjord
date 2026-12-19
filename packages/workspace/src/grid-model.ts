export type GridRow = { id: string | number; [key: string]: string | number | boolean | null | undefined }
export type GridColumn = {
  key: string
  label: string
  width?: number
  frozen?: boolean
  editable?: boolean
  aggregate?: 'sum' | 'mean' | 'count'
}
export type GridQuery = {
  page: number
  pageSize: number
  sort: {key: string; descending: boolean}[]
  filters: Record<string, string>
}

export type View = Pick<GridQuery, 'sort' | 'filters'> & {
  group: string
  order: string[]
  widths: Record<string, number>
  frozen: Record<string, boolean>
}
export const defaults: View = {sort: [], filters: {}, group: '', order: [], widths: {}, frozen: {}}
export const clamp = (n:number, min:number, max:number) => Math.max(min, Math.min(n,max))
export const widthOf = (n=160) => Number.isFinite(n) ? clamp(Math.round(n),96,800) : 160
const object = (v:unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

// Project persisted views onto the current schema. Never forward unknown keys to a remote source.
export function sanitize(data:unknown, columns:readonly GridColumn[]): View {
  if (!object(data)) return defaults
  const keys = new Set(columns.map(c => c.key))
  const valid = (k:unknown): k is string => typeof k === 'string' && keys.has(k)
  const sorted = new Set<string>()
  const sort: GridQuery['sort'] = []
  if (Array.isArray(data.sort)) for (const s of data.sort) {
    if (!object(s) || !valid(s.key) || sorted.has(s.key)) continue
    sorted.add(s.key)
    sort.push({key:s.key, descending:s.descending === true})
  }
  const entries = (obj:unknown) => Object.entries(object(obj) ? obj : {}).filter(([key]) => valid(key))
  return {
    sort, group:valid(data.group) ? data.group : '',
    order:Array.isArray(data.order) ? [...new Set<string>(data.order.filter(valid))] : [],
    filters:Object.fromEntries(entries(data.filters).filter(([,x])=>typeof x === 'string' && x)) as View['filters'],
    widths:Object.fromEntries(entries(data.widths).filter(([,x])=>Number.isFinite(x))) as View['widths'],
    frozen:Object.fromEntries(entries(data.frozen).filter(([,x])=>typeof x === 'boolean')) as View['frozen'],
  }
}

export function arrange(columns: readonly GridColumn[], view: View) {
  const order = new Map(view.order.map((key,i)=>[key,i]))
  let offset = 0
  return columns.map(c => ({
    ...c,
    frozen:Object.hasOwn(view.frozen,c.key) ? view.frozen[c.key] : !!c.frozen,
    width:widthOf(Object.hasOwn(view.widths,c.key) ? view.widths[c.key] : c.width),
  })).sort((a,b) => Number(b.frozen) - Number(a.frozen) ||
    (order.get(a.key) ?? Infinity) - (order.get(b.key) ?? Infinity)
  ).map(c => {
    const start = offset
    offset += c.width
    return {...c,start}
  })
}

const collator = new Intl.Collator('en',{sensitivity:'base',numeric:true})
export function queryRows(rows:readonly GridRow[], {sort,filters}:Pick<View,'sort'|'filters'>) {
  const fields = Object.entries(filters).map(([k,v])=>[k,v.toLowerCase()])
  const selected = fields.length
    ? rows.filter(row=>fields.every(([k,v])=>String(row[k] ?? '').toLowerCase().includes(v)))
    : rows
  if (!sort.length) return selected
  return [...selected].sort((a,b)=>{
    for (const {key,descending} of sort) {
      const x=a[key], y=b[key]
      const diff = typeof x==='number' && typeof y==='number' ? x-y : collator.compare(String(x ?? ''), String(y ?? ''))
      if (diff) return descending ? -diff : diff
    }
    return 0
  })
}

export type Line = {
  key: string
  row?: GridRow
  level: number
  expanded?: boolean
  title?: string
  totals?: Record<string,number>
}
function aggregate(rows:GridRow[], columns:readonly GridColumn[]) {
  return Object.fromEntries(columns.filter(c=>c.aggregate).map(c=>{
    if (c.aggregate==='count') return [c.key,rows.length]
    let sum=0, n=0
    for (const row of rows) {
      const v = row[c.key]
      if (typeof v === 'number' && Number.isFinite(v)) { sum+=v; n++ }
    }
    return [c.key,c.aggregate==='mean' && n ? Number((sum/n).toFixed(2)) : sum]
  }))
}
function dataKey(id:GridRow['id']) {
  return typeof id + ':' + id
}

/** Grouping is a flat projection. Clearing it restores the parent hierarchy. */
export function lines(rows:readonly GridRow[], columns:readonly GridColumn[], group:string, parentKey:string|undefined, collapsed:Set<string>) {
  const result: Line[] = []
  if (group) {
    const groups = new Map<GridRow[string], GridRow[]>()
    for (const row of rows) {
      const value = row[group] ?? null
      if (!groups.has(value)) groups.set(value,[])
      groups.get(value)!.push(row)
    }
    for (const [value,items] of groups) {
      const key = JSON.stringify([group,value])
      const expanded = !collapsed.has(key)
      result.push({key, level:1, title:String(value ?? 'Unassigned')+' ('+items.length+')', expanded, totals:aggregate(items,columns)})
      if (expanded) for (const row of items) result.push({key:dataKey(row.id),row,level:2})
    }
  } else if (parentKey) {
    // Orphans after filtering become roots. Visit every node at most once, including cycles.
    const ids = new Set(rows.map(r=>r.id))
    const children = new Map<GridRow['id'],GridRow[]>()
    const roots:GridRow[]=[]
    for (const row of rows) {
      const id = row[parentKey]
      if ((typeof id!=='string' && typeof id!=='number') || !ids.has(id) || id===row.id) roots.push(row)
      else {
        if (!children.has(id)) children.set(id,[])
        children.get(id)!.push(row)
      }
    }
    const seen = new Set<GridRow['id']>()
    function visit(root:GridRow) {
      const stack = [{row:root,level:1,show:true}]
      while (stack.length) {
        const {row,level,show} = stack.pop()!
        if (seen.has(row.id)) continue
        seen.add(row.id)
        const key = dataKey(row.id)
        const kids = children.get(row.id) ?? []
        const expanded = kids.length ? !collapsed.has(key) : undefined
        if (show) result.push({key,row,level,expanded})
        for (let i=kids.length-1;i>=0;i--) stack.push({row:kids[i],level:level+1,show:show && !!expanded})
      }
    }
    for (const root of roots) visit(root)
    for (const row of rows) if (!seen.has(row.id)) visit(row)
  } else {
    for (const row of rows) result.push({key:dataKey(row.id),row,level:1})
  }
  return result
}

import { useEffect, useState } from 'react'
import { defaults, sanitize, widthOf, type View, type GridColumn } from './grid-model.js'

type Props = {
  columns: readonly GridColumn[]
  storageKey?: string
  view: View
  apply: (next:View) => void
}

function SavedViews({storageKey,view,apply,columns}:Props) {
  const [views,setViews] = useState<Map<string,unknown>>(new Map())
  const [name,setName] = useState('')
  const [message,setMessage] = useState('')
  useEffect(()=>{
    if (!storageKey) return
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '{}')
      if (data && typeof data==='object' && !Array.isArray(data)) setViews(new Map(Object.entries(data)))
    } catch { setMessage('Saved views unavailable. Changes will stay in memory.') }
  },[storageKey])
  function update(remove:boolean) {
    const key = name.trim()
    const next = new Map(views)
    if (remove) next.delete(key)
    else next.set(key,view)
    setViews(next)
    setMessage(remove?'View removed.':'View saved.')
    if (remove) setName('')
    if (storageKey) try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(next)))
    } catch { setMessage('Changes are in memory only. Local storage is unavailable.') }
  }
  return <div className="fj-dg-tools">
    <label>Saved view
      <select className="fj-input" value="" onChange={e=>{
        const key=e.target.value
        if (!key) return
        setName(key)
        apply(sanitize(views.get(key),columns))
        setMessage('Loaded '+key)
      }}>
        <option value="">Load a view</option>
        {[...views.keys()].map(key=><option key={key}>{key}</option>)}
      </select>
    </label>
    <label>View name<input className="fj-input" maxLength={64} value={name} onChange={e=>setName(e.target.value)}/></label>
    <button className="fj-button" type="button" disabled={!name.trim()} onClick={()=>update(false)}>
      {views.has(name.trim())?'Update view':'Save view'}
    </button>
    <button className="fj-button" data-variant="secondary" type="button" disabled={!views.has(name.trim())} onClick={()=>update(true)}>Remove view</button>
    <span role="status">{message}</span>
  </div>
}

export function GridTools(props:Props) {
  const {columns,view,apply} = props
  const [key,setKey] = useState('')
  const i = Math.max(0,columns.findIndex(c=>c.key===key))
  const column = columns[i]
  function move(delta:number) {
    const order = columns.map(c=>c.key)
    order.splice(i,1)
    order.splice(i+delta,0,column.key)
    setKey(column.key)
    apply({...view,order})
  }
  const options = columns.map(c=><option key={c.key} value={c.key}>{c.label}</option>)
  return <>
    <div className="fj-dg-tools">
      <label>Column<select className="fj-input" value={column.key} onChange={e=>setKey(e.target.value)}>{options}</select></label>
      <label>Filter {column.label}
        <input type="search" className="fj-input" placeholder="Contains…" value={Object.hasOwn(view.filters,column.key)?view.filters[column.key]:''}
          onChange={e=>apply({...view,filters:{...view.filters,[column.key]:e.target.value}})}/>
      </label>
      <label>Group by<select className="fj-input" value={view.group} onChange={e=>apply({...view,group:e.target.value})}>
        <option value="">No grouping</option>{options}
      </select></label>
      <button type="button" data-variant="secondary" className="fj-button" onClick={()=>{setKey('');apply(defaults)}}>Reset grid</button>
    </div>
    {Object.entries(view.filters).length>0 && <div className="fj-dg-tools">
      {Object.entries(view.filters).map(([k,v])=><button key={k} type="button" className="fj-button" data-variant="secondary"
        onClick={()=>apply({...view,filters:{...view.filters,[k]:''}})}>
        Clear {columns.find(c=>c.key===k)?.label} “{v}” ×
      </button>)}
    </div>}
    <details>
      <summary>Columns and saved views</summary>
      <div className="fj-dg-tools">
        <label>{column.label} width ({column.width}px)
          <input type="range" min={96} max={800} value={column.width}
            onChange={e=>apply({...view,widths:{...view.widths,[column.key]:widthOf(e.target.valueAsNumber)}})}/>
        </label>
        <label className="fj-dg-check"><input type="checkbox" checked={column.frozen}
          onChange={e=>{setKey(column.key);apply({...view,frozen:{...view.frozen,[column.key]:e.target.checked}})}}/>
          Freeze {column.label}
        </label>
        {[-1,1].map(delta=><button type="button" key={delta} className="fj-button" data-variant="secondary"
          disabled={columns[i+delta]?.frozen!==column.frozen} onClick={()=>move(delta)}>
          Move {column.label} {delta<0?'earlier':'later'}
        </button>)}
      </div>
      <SavedViews key={props.storageKey} {...props}/>
    </details>
  </>
}

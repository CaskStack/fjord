import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type KeyboardEvent } from 'react'
import { arrange, clamp, defaults, lines, queryRows, sanitize, widthOf,
  type GridColumn, type GridRow, type GridQuery, type View } from './grid-model.js'
import { GridTools } from './grid-tools.js'

export type { GridColumn, GridRow, GridQuery } from './grid-model.js'

export interface DataGridProps {
  label: string
  /** Stable unique IDs, even when applying sort and filter changes. */
  rows: readonly GridRow[]
  /** Use nonempty unique keys. Frozen columns appear first. */
  columns: readonly GridColumn[]
  height?: number
  rowHeight?: number
  parentKey?: string
  onEdit?: (row:GridRow,key:string,value:string|number|boolean) => void
  /** Zero-based remote page. Supply only the requested rows. Grouping is page-local. */
  server?: {page:number;pageSize:number;total:number;loading?:boolean;onQuery:(query:GridQuery)=>void}
  /** Set a unique localStorage key to retain named views between visits. */
  storageKey?: string
  material?: 'solid'|'glass'|'crystal'|'frosted'|'elevated'
  /** Receives matching rows including collapsed descendants, and columns in display order. */
  actions?: (rows:readonly GridRow[],columns:readonly GridColumn[]) => ReactNode
}

const styles = `
.fj-dg{min-width:0;color:var(--fj-text,CanvasText);overflow-wrap:anywhere}
.fj-dg .fj-dg-tools{display:flex;align-items:end;flex-wrap:wrap;gap:.65rem;margin-block:.6rem}
.fj-dg-tools>*{min-width:0;max-width:100%}
.fj-dg-tools label{display:grid;gap:.3rem;font-size:.875rem;font-weight:550}
.fj-dg-tools label.fj-dg-check{display:flex;align-items:center;min-height:44px}
.fj-dg-tools :is(input,select){min-width:0;max-width:100%;accent-color:var(--fj-primary)}
.fj-dg-tools input[type=range]{min-height:32px}
.fj-dg summary{cursor:pointer;padding-block:.6rem;font-weight:600}
.fj-dg [role=row]{box-sizing:border-box;display:flex;align-items:stretch;position:absolute;min-width:100%}
.fj-dg .fj-virtual-grid{position:relative;overflow:auto;overflow-anchor:none;box-sizing:border-box}
.fj-dg .fj-virtual-grid>[role=row]{position:sticky;top:0;z-index:3;background:var(--fj-bg,Canvas)}
.fj-dg [role=rowgroup]{position:relative}
.fj-dg [role=row]>div{position:relative;box-sizing:border-box;align-content:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-inline:.65rem}
.fj-dg [role=row] [data-pinned=true]{position:sticky;z-index:1;background:var(--fj-surface,Canvas)}
.fj-dg [role=row] [data-edge=true]{border-inline-end:1px solid var(--fj-border,GrayText)}
.fj-dg [role=row][data-group=true]>div{font-weight:650;background:var(--fj-bg,Canvas)}
.fj-dg [role=columnheader]{cursor:pointer;padding-inline-end:1.1rem;user-select:none}
.fj-dg .fj-dg-resize{position:absolute;inset-block:0;inset-inline-end:0;width:16px;cursor:col-resize;touch-action:none}
.fj-dg .fj-dg-resize::after{content:"";position:absolute;inset-block:24%;inset-inline-end:5px;width:2px;background:var(--fj-border,GrayText);opacity:.65}
.fj-dg [aria-readonly=false]{cursor:text}
.fj-dg [role=gridcell] :is(input,select){box-sizing:border-box;width:100%;min-width:0;font:inherit;padding:.15rem;color:inherit;background:var(--fj-surface,Canvas)}
.fj-dg :focus-visible{outline:2px solid var(--fj-focus,Highlight);outline-offset:2px}
.fj-dg .fj-virtual-grid:focus [data-active=true]{outline:2px solid var(--fj-focus,Highlight);outline-offset:-3px}
.fj-dg [role=gridcell] button{min-height:28px;min-width:28px;border:0;border-radius:.4rem;background:transparent;color:inherit;cursor:pointer}
.fj-dg [role=gridcell] button:hover{background:var(--fj-line)}
.fj-dg .fj-dg-note{font-size:.875rem;color:var(--fj-muted,CanvasText);margin-block:.65rem}
`

export function DataGrid(props: DataGridProps) {
  // Row IDs and column keys may overlap across accounts. Discard the entire
  // view, including uncontrolled edit inputs, before binding new callbacks.
  return <GridBody key={props.storageKey} {...props}/>
}

function GridBody({label,rows,columns,height=380,rowHeight=44,parentKey,onEdit,server,storageKey,material,actions}:DataGridProps) {
  const id = useId()
  const viewport = useRef<HTMLDivElement>(null)
  const [settings,setSettings] = useState<View>(defaults)
  const [collapsed,setCollapsed] = useState(new Set<string>())
  const [position,setPosition] = useState({top:0,left:0,width:760})
  const [cursor,setCursor] = useState({r:0,c:0})
  const [edit,setEdit] = useState<{row:string; key:string}>()
  const drag = useRef<{x:number;width:number}|undefined>(undefined)
  const view = useMemo(()=>sanitize(settings,columns),[settings,columns])
  const cols = useMemo(()=>arrange(columns,view),[columns,view])
  const data = useMemo(()=>server ? rows : queryRows(rows,view),[rows,view,!!server])
  const items = useMemo(()=>lines(data,columns,view.group,parentKey,collapsed),[data,columns,view.group,parentKey,collapsed])
  const tree = !!(parentKey || view.group)
  const line = Number.isFinite(rowHeight) ? Math.max(40,Math.floor(rowHeight)) : 44
  const size = Number.isFinite(height) ? Math.max(3*line,Math.floor(height)) : 380

  function measure(el:HTMLDivElement) {
    setPosition({top:el.scrollTop,left:Math.abs(el.scrollLeft),width:el.clientWidth || 760})
  }
  useEffect(()=>{
    const el=viewport.current
    if (!el) return
    measure(el)
    if (typeof ResizeObserver==='undefined') return
    const observer=new ResizeObserver(()=>measure(el))
    observer.observe(el)
    return ()=>observer.disconnect()
  },[!!columns.length])
  useEffect(()=>{
    const el=viewport.current
    if (!el) return
    el.scrollTop=0
    setCursor({r:0,c:0})
    setEdit(undefined)
    measure(el)
  },[server?.page])
  if (!cols.length) return <p role="status">No columns</p>
  // Leave enough room for an unfrozen column on a narrow display.
  const pinsFor = (space:number)=>cols.filter(c=>c.frozen && c.start+c.width<=space-96)
  const pinned = pinsFor(position.width)
  const pinWidth = pinned.reduce((w,c)=>w+c.width,0)
  const width = cols.at(-1)!.start+cols.at(-1)!.width
  const left = Math.min(position.left,Math.max(0,width-position.width))
  const inWindow = cols.flatMap((c,i)=>i<pinned.length ||
    (c.start+c.width>left+pinWidth-100 && c.start<left+position.width+100) ? [i] : [])
  const first = clamp(Math.floor(position.top/line),0,Math.max(0,items.length-1))
  const start = Math.max(0,first-2)
  const end = Math.min(items.length,first+Math.ceil(size/line)+2)
  const row = cursor.r && items.length ? clamp(cursor.r,start+1,end) : 0
  const col = inWindow.includes(cursor.c) ? cursor.c : inWindow[pinned.length] ?? 0
  const cellId = (r:number,c:number)=>id+'-'+r+'-'+c
  const pageSize = Math.max(1,server?.pageSize ?? 1)
  const pages = Math.max(1,Math.ceil((server?.total ?? 0)/pageSize))
  const page = clamp(server?.page ?? 0,0,pages-1)

  function request(next:View,at:number) {
    server?.onQuery({sort:next.sort,filters:next.filters,page:at,pageSize})
  }
  function apply(next:View) {
    const clean=sanitize(next,columns)
    const queryChanged = JSON.stringify([clean.filters,clean.sort])!==JSON.stringify([view.filters,view.sort])
    setSettings(clean)
    if (queryChanged) request(clean,0)
    if (queryChanged || clean.group!==view.group) move(0,0)
    if (clean.group!==view.group) setCollapsed(new Set())
  }
  function move(r:number,c:number) {
    const el=viewport.current!
    const next=clamp(r,0,items.length)
    const x=clamp(c,0,cols.length-1)
    const target=cols[x]
    const available=(el.clientHeight||size)-line
    if (!next || (next-1)*line<el.scrollTop) el.scrollTop=Math.max(0,(next-1)*line)
    else if (next*line>el.scrollTop+available) el.scrollTop=next*line-available
    // A keyboard event can precede the resize observer and scroll callbacks.
    const space=el.clientWidth || position.width
    const offset=Math.abs(el.scrollLeft)
    const pins=pinsFor(space)
    const inset=pins.reduce((sum,c)=>sum+c.width,0)
    if (x>=pins.length) {
      const dir=window.getComputedStyle(el).direction==='rtl' ? -1 : 1
      if (target.start<offset+inset || target.width>space-inset) el.scrollLeft=dir*(target.start-inset)
      else if (target.start+target.width>offset+space) el.scrollLeft=dir*(target.start+target.width-space)
    } else if (!x) el.scrollLeft=0
    measure(el)
    setCursor({r:next,c:x})
    setEdit(undefined)
  }
  function sort(c:number,multi:boolean) {
    const key=cols[c].key
    const prior=view.sort.find(s=>s.key===key)
    const next=multi ? [...view.sort] : []
    const idx=next.findIndex(s=>s.key===key)
    next.splice(idx<0 ? next.length : idx,idx<0 ? 0 : 1,...prior?.descending ? [] : [{key,descending:!!prior}])
    apply({...view,sort:next})
    move(0,c)
  }
  function toggle(key:string) {
    const next=new Set(collapsed)
    if (!next.delete(key)) next.add(key)
    setCollapsed(next)
  }
  function editable(c:number) {
    return !!(onEdit && cols[c].editable && cols[c].key!=='id' && cols[c].key!==parentKey)
  }
  function begin(r:number,c:number) {
    const entry=items[r-1]
    if (entry?.row && editable(c)) setEdit({row:entry.key,key:cols[c].key})
  }
  function navigate(e:KeyboardEvent<HTMLDivElement>) {
    if (e.target!==e.currentTarget || e.altKey) return
    const jump = e.ctrlKey || e.metaKey
    const stride = Math.max(1,Math.floor(((e.currentTarget.clientHeight||size)-line)/line))
    const dir = window.getComputedStyle(e.currentTarget).direction==='rtl' ? -1 : 1
    const item=items[row-1]
    switch(e.key) {
      case 'ArrowDown':move(row+1,col);break
      case 'ArrowUp':move(row-1,col);break
      case 'ArrowRight':move(row,col+dir);break
      case 'ArrowLeft':move(row,col-dir);break
      case 'Home':move(jump?0:row,0);break
      case 'End':move(jump?items.length:row,cols.length-1);break
      case 'PageUp':move(row-stride,col);break
      case 'PageDown':move(row+stride,col);break
      case 'F2':begin(row,col);break
      case 'Enter':case ' ':
        if (!row) sort(col,e.shiftKey)
        else if (item.expanded!==undefined && col===0) toggle(item.key)
        else begin(row,col)
        break
      default:return
    }
    e.preventDefault()
  }
  function focus(r:number,c:number) {
    viewport.current!.focus({preventScroll:true})
    move(r,c)
  }
  function content(r:number,i:number) {
    const c=cols[i]
    const entry=items[r-1]
    const item=entry.row
    const value=item?.[c.key]
    if (item && edit?.row===entry.key && edit.key===c.key && editable(i)) {
      const props={
        'aria-label':'Edit '+c.label,autoFocus:true,defaultValue:String(value??''),
        onBlur:()=>setEdit(undefined),
        onClick:(e:React.MouseEvent)=>e.stopPropagation(),
        onKeyDown:(e:KeyboardEvent<HTMLInputElement|HTMLSelectElement>)=>{
          if (e.key!=='Enter' && e.key!=='Escape') return
          e.preventDefault()
          e.stopPropagation()
          if (e.key==='Enter') {
            const text=e.currentTarget.value
            if (typeof value==='number' && (!text.trim() || !Number.isFinite(Number(text)))) {
              e.currentTarget.reportValidity()
              return
            }
            onEdit!(item,c.key,typeof value==='number'?Number(text):typeof value==='boolean'?text==='true':text)
          }
          focus(r,i)
        },
      }
      return typeof value==='boolean'
        ? <select {...props}><option value="true">True</option><option value="false">False</option></select>
        : <input {...props} type={typeof value==='number'?'number':'text'} required={typeof value==='number'} step="any"/>
    }
    const summary=entry.totals && Object.hasOwn(entry.totals,c.key) ? c.aggregate+' '+entry.totals[c.key] : ''
    return <>
      {i===0 && tree && <span style={{paddingInlineStart:Math.min(4,entry.level-1)*12}}>
        {entry.expanded!==undefined && <button type="button" tabIndex={-1}
          aria-label={(entry.expanded?'Collapse ':'Expand ')+(entry.title??String(value??item?.id))}
          aria-expanded={entry.expanded} onClick={e=>{e.stopPropagation();focus(r,i);toggle(entry.key)}}>
          {entry.expanded?'▾':'▸'}
        </button>}
        {entry.title}{entry.title && summary?' · ':''}
      </span>}
      {item ? String(value??'') : summary}
    </>
  }
  function renderRow(r:number) {
    const entry=items[r-1]
    let edge=0
    return <div key={entry?.key??'header'} role="row" aria-rowindex={r+1} aria-expanded={entry?.expanded}
      aria-level={tree ? entry?.level : undefined} data-group={!!r&&!entry.row}
      style={{top:r?(r-1)*line:0,width,height:line}}>
      {inWindow.map(i=>{
        const c=cols[i]
        const frozen=i<pinned.length
        const gap=c.start-edge
        edge=c.start+c.width
        const attrs={
          id:cellId(r,i),'aria-colindex':i+1,'data-active':row===r && col===i,
          'data-pinned':frozen,'data-edge':i===pinned.length-1,
          style:{marginInlineStart:gap,flex:'0 0 '+c.width+'px',insetInlineStart:frozen?c.start:undefined},
        }
        if (r) return <div {...attrs} key={c.key} role="gridcell" aria-readonly={!entry.row||!editable(i)}
          onClick={()=>focus(r,i)} onDoubleClick={()=>begin(r,i)}>{content(r,i)}</div>
        const index=view.sort.findIndex(s=>s.key===c.key)
        const order=view.sort[index]
        return <div {...attrs} key={c.key} role="columnheader" data-sortable="true"
          aria-sort={index===0 ? order.descending?'descending':'ascending' : undefined}
          aria-label={c.label+(order?' sorted '+(order.descending?'descending':'ascending')+', priority '+(index+1):'')}
          onClick={e=>{viewport.current!.focus({preventScroll:true});sort(i,e.shiftKey)}}>
          {c.label}{order ? (order.descending?' ↓':' ↑')+(index+1) : ''}
          <span className="fj-dg-resize" aria-hidden="true" onClick={e=>e.stopPropagation()}
            onPointerDown={e=>{
              if (e.button!==0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current={x:e.clientX,width:c.width}
            }}
            onPointerMove={e=>{
              if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
              const direction=window.getComputedStyle(e.currentTarget).direction==='rtl'?-1:1
              const n=widthOf(drag.current.width+direction*(e.clientX-drag.current.x))
              setSettings(prev=>({...prev,widths:{...prev.widths,[c.key]:n}}))
            }}
            onLostPointerCapture={()=>{drag.current=undefined}}/>
        </div>
      })}
    </div>
  }
  return <div className="fj-dg" data-fjord-material={material}>
    <style>{styles}</style>
    <GridTools columns={cols} storageKey={storageKey} view={view} apply={apply}/>
    {actions?.(data,cols)}
    <div className="fj-dg-note" id={id+'-help'}>
      Navigate with arrows. Enter sorts a header. Hold Shift to add a sort.
      {tree && ' Enter on the first cell expands or collapses a row.'}
      {onEdit && ' Double-click or press F2 to edit. Enter saves and Escape cancels.'}
    </div>
    <div role={tree?'treegrid':'grid'} ref={viewport} tabIndex={0} aria-label={label} aria-describedby={id+'-help'}
      aria-rowcount={items.length+1} aria-colcount={cols.length} aria-activedescendant={cellId(row,col)}
      aria-busy={!!server?.loading} className="fj-virtual-grid fj-pane" style={{height:size}}
      onKeyDown={navigate} onScroll={e=>measure(e.currentTarget)}>
      {renderRow(0)}
      <div role="rowgroup" style={{width,height:line*items.length}}>
        {items.slice(start,end).map((_,i)=>renderRow(start+i+1))}
      </div>
    </div>
    <div className="fj-dg-tools">
      <span role="status">{server?.loading?'Loading rows…':!data.length?'No matching rows':
        server ? 'Page '+(page+1)+' of '+pages+' · '+server.total+' rows' : data.length+' matching rows'}</span>
      {server && <>
        <button type="button" className="fj-button" data-variant="secondary" disabled={!page||server.loading} onClick={()=>request(view,page-1)}>Previous page</button>
        <button type="button" className="fj-button" data-variant="secondary" disabled={page+1>=pages||server.loading} onClick={()=>request(view,page+1)}>Next page</button>
      </>}
    </div>
  </div>
}

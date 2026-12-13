import type { MaterialProps } from './material.js'
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

type RecordRow = { id: string | number }

export type VirtualColumn<T extends RecordRow> = {
  key: Extract<keyof T, string>
  label: string
  /** Minimum width in pixels. */
  width?: number
  sortable?: boolean
  /** Display only. Use text or non-interactive content that fits on one line. */
  render?: (row: T) => ReactNode
}

export type VirtualGridProps<T extends RecordRow> = MaterialProps & {
  label: string
  rows: readonly T[]
  columns: readonly VirtualColumn<T>[]
  height?: number
  rowHeight?: number
  overscan?: number
  className?: string
}

const collator = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'})
const size = (input:number, fallback:number, min:number) =>
  Number.isFinite(input) ? Math.max(min, Math.floor(input)) : fallback

/** Client-side row windowing with a sticky header. Supply stable, unique row IDs and column keys. */
export function VirtualGrid<T extends RecordRow>({
  material, rows, columns, label, height = 360, rowHeight = 44, overscan = 3, className,
}: VirtualGridProps<T>) {
  const id = useId()
  const viewport = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(0)
  const [cursor, setCursor] = useState({row:0, col:0})
  const [sort, setSort] = useState<{key:VirtualColumn<T>['key'], descending:boolean}>()
  const order = sort && columns.some(c => c.key === sort.key && c.sortable !== false) ? sort : undefined
  const data = useMemo(() => {
    if (!order) return rows
    return [...rows].sort((a,b) => {
      const x = a[order.key], y = b[order.key]
      const diff = typeof x === 'number' && typeof y === 'number'
        ? x - y : collator.compare(String(x ?? ''), String(y ?? ''))
      return order.descending ? -diff : diff
    })
  }, [rows, order])

  const line = size(rowHeight, 44, 32)
  const heightPx = size(height, 360, line * 2 + 24)
  const extra = size(overscan, 3, 0)
  const widths = columns.map(c => size(c.width ?? 160, 160, 64))
  const track = {
    gridTemplateColumns: widths.map(w => 'minmax(' + w + 'px, 1fr)').join(' '),
    minWidth: widths.reduce((a,b) => a+b, 0), height:line,
  }
  // The header is logical row zero. All data row indices below start at one.
  const first = Math.max(0, Math.min(Math.floor(top / line), data.length - 1))
  const start = Math.max(0, first - extra)
  const end = Math.min(data.length, first + Math.ceil(heightPx / line) + extra)
  const row = Math.min(cursor.row, data.length)
  const col = Math.min(cursor.col, columns.length - 1)
  const cell = (r:number, c:number) => id + '-' + r + '-' + c
  const active = cell(row, col)

  function move(r:number, c:number) {
    const el = viewport.current!
    const next = Math.max(0, Math.min(data.length, r))
    const column = Math.max(0, Math.min(columns.length-1, c))
    const capacity = (el.clientHeight || heightPx) - line
    if (next === 0 || (next-1)*line < el.scrollTop) el.scrollTop = Math.max(0,(next-1)*line)
    else if (next*line > el.scrollTop + capacity) el.scrollTop = next*line - capacity
    setTop(el.scrollTop)
    // Header cells share the same horizontal tracks even when the requested row is unmounted.
    const rect = el.ownerDocument.getElementById(cell(0,column))?.getBoundingClientRect()
    if (rect) {
      const left = el.getBoundingClientRect().left + el.clientLeft
      if (rect.left < left) el.scrollLeft += rect.left - left
      else if (rect.right > left + el.clientWidth) el.scrollLeft += rect.right - left - el.clientWidth
    }
    setCursor({row:next, col:column})
  }

  function header(index:number) {
    move(0,index)
    const {key,sortable} = columns[index]
    if (sortable !== false) setSort({key, descending:order?.key === key && !order.descending})
  }

  function navigate(e:KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.shiftKey) return
    const page = Math.max(1,Math.floor((e.currentTarget.clientHeight || heightPx)/line)-1)
    switch (e.key) {
      case 'ArrowUp': move(row-1,col); break
      case 'ArrowDown': move(row+1,col); break
      case 'ArrowLeft': move(row,col-1); break
      case 'ArrowRight': move(row,col+1); break
      case 'PageUp': move(row-page,col); break
      case 'PageDown': move(row+page,col); break
      case 'Home': move(e.ctrlKey || e.metaKey ? 0 : row,0); break
      case 'End': move(e.ctrlKey || e.metaKey ? data.length : row, columns.length-1); break
      case 'Enter': case ' ':
        if (row !== 0) return
        header(col)
        break
      default: return
    }
    e.preventDefault()
  }

  if (!columns.length) return <div role="status">No columns</div>
  return <div>
    <span hidden id={id+'-help'}>Use arrow keys to navigate. Enter on a sortable header changes the order.</span>
    <div ref={viewport} data-fjord-material={material} className={['fj-virtual-grid fj-pane',className].filter(Boolean).join(' ')}
      style={{height:heightPx}} role="grid" tabIndex={0} aria-label={label} aria-readonly="true"
      aria-describedby={id+'-help'} aria-rowcount={data.length+1} aria-colcount={columns.length}
      aria-activedescendant={row && (row <= start || row > end) ? cell(0,col) : active}
      onKeyDown={navigate} onScroll={event => {
        const y = event.currentTarget.scrollTop
        const available = (event.currentTarget.clientHeight || heightPx) - line
        setTop(y)
        setCursor(prev => {
          if (prev.row === 0) return prev
          const next = Math.min(data.length, Math.max(Math.ceil(y / line)+1,
            Math.min(prev.row, Math.floor((y+available)/line))))
          return next === prev.row ? prev : {...prev, row:next}
        })
      }}>
      <div role="row" aria-rowindex={1} style={track}>
        {columns.map(({key,label,sortable},i) =>
          <div role="columnheader" id={cell(0,i)} key={key} data-active={active === cell(0,i)}
            aria-sort={order?.key === key ? order.descending ? 'descending' : 'ascending' : undefined}
            data-sortable={sortable !== false} onClick={() => { viewport.current?.focus({preventScroll:true}); header(i) }}>
            {label}{sortable !== false && <span aria-hidden="true">
              {order?.key !== key ? ' ↕' : order.descending ? ' ↓' : ' ↑'}
            </span>}
          </div>)}
      </div>
      <div role="rowgroup" style={{height:data.length*line, minWidth:track.minWidth}}>
        {data.slice(start,end).map((item,index) => {
          const r = start+index+1
          return <div role="row" aria-rowindex={r+1} key={item.id} style={{...track, top:(r-1)*line}}>
            {columns.map(({key,render},i) =>
              <div role="gridcell" id={cell(r,i)} key={key} data-active={active === cell(r,i)}
                onClick={() => { viewport.current?.focus({preventScroll:true}); move(r,i) }}>
                {render ? render(item) : String(item[key] ?? '')}
              </div>)}
          </div>
        })}
      </div>
    </div>
    {!data.length && <div role="status">No rows</div>}
  </div>
}

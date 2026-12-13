import type { MaterialProps } from './material.js'
import { useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react'

export type TableProps = MaterialProps & ComponentPropsWithRef<'table'> & { caption?: string }

export function Table({ material, caption, className, children, ...props }: TableProps) {
  return (
    <div data-fjord-material={material} className="fj-table-scroll fj-pane" tabIndex={0} role="region"
      aria-label={caption ?? props['aria-label'] ?? 'Table'}>
      <table {...props} className={['fj-table', className].filter(Boolean).join(' ')}>
        {caption && <caption>{caption}</caption>}
        {children}
      </table>
    </div>
  )
}

type Row = { id: string | number }

export type DataColumn<T extends Row> = {
  key: Extract<keyof T, string>
  label: string
  sortable?: boolean
  /** Match the full displayed string of the raw value, independent of render. */
  filterable?: boolean
  render?: (row: T) => ReactNode
}

export type DataTableProps<T extends Row> = MaterialProps & {
  caption: string
  rows: readonly T[]
  columns: readonly DataColumn<T>[]
  pageSize?: number
  pageSizeOptions?: readonly number[]
  columnVisibility?: boolean
  multiSort?: boolean
  selectable?: boolean
  selectAllMatching?: boolean
  onSelectionChange?: (ids: T['id'][]) => void
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** IDs must be stable and unique. Search and sorting use the raw column values. */
export function DataTable<T extends Row>({
  material, caption, rows, columns, pageSize = 10, pageSizeOptions, columnVisibility = false,
  multiSort = false, selectable = false, selectAllMatching = false, onSelectionChange,
}: DataTableProps<T>) {
  const [filter, setFilter] = useState('')
  type Key = DataColumn<T>['key']
  const [sorts, setSorts] = useState<{ key: Key, descending: boolean }[]>([])
  const [hidden, setHidden] = useState<Set<Key>>(() => new Set())
  const [filters, setFilters] = useState<Map<Key, string>>(() => new Map())
  const [chosenSize, setChosenSize] = useState<number>()
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<T['id']>>(() => new Set())

  function commit(next: Set<T['id']>) {
    setSelected(next)
    onSelectionChange?.([...next])
  }

  // Keep hidden selections when filtering, but prune IDs removed from the data.
  useEffect(() => {
    if (!selected.size) return
    const ids = new Set(rows.map(row => row.id))
    const next = new Set([...selected].filter(id => ids.has(id)))
    if (next.size !== selected.size) {
      setSelected(next)
      onSelectionChange?.([...next])
    }
  }, [rows, selected, onSelectionChange])

  const displayed = useMemo(() => {
    if (!columnVisibility) return columns
    const shown = columns.filter(col => !hidden.has(col.key))
    // A changed schema can remove the only remaining visible column.
    return shown.length ? shown : columns.slice(0, 1)
  }, [columns, columnVisibility, hidden])
  const activeSorts = useMemo(() => {
    const valid = sorts.filter(sort => displayed.some(col => col.key === sort.key && col.sortable !== false))
    return multiSort ? valid : valid.slice(0, 1)
  }, [displayed, sorts, multiSort])

  // Filter controls remain available when their data column is hidden.
  const facets = useMemo(() => columns.filter(col => col.filterable).map(({key, label}) => {
    const values = new Set(rows.map(row => String(row[key] ?? '')))
    const value = filters.get(key)
    if (value !== undefined) values.add(value)
    return {key, label, value, options: [...values].sort(collator.compare)}
  }), [columns, rows, filters])

  const matches = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase()
    const result = rows.filter(row =>
      facets.every(({key, value}) => value === undefined || String(row[key] ?? '') === value) &&
      (!query || columns.some(({key}) => String(row[key] ?? '').toLocaleLowerCase().includes(query))))
    if (activeSorts.length) {
      result.sort((a, b) => {
        for (const {key, descending} of activeSorts) {
          const x = a[key]
          const y = b[key]
          const order = typeof x === 'number' && typeof y === 'number'
            ? x - y : collator.compare(String(x ?? ''), String(y ?? ''))
          if (order) return descending ? -order : order
        }
        return 0
      })
    }
    return result
  }, [rows, columns, filter, facets, activeSorts])

  const initialSize = Number.isFinite(pageSize) ? Math.max(1, Math.trunc(pageSize)) : 10
  const sizes = [...new Set([initialSize, ...(pageSizeOptions ?? []).filter(n => Number.isSafeInteger(n) && n > 0)])]
    .sort((a, b) => a - b)
  const limit = chosenSize && sizes.includes(chosenSize) ? chosenSize : initialSize
  const count = Math.max(1, Math.ceil(matches.length / limit))
  const current = Math.min(page, count)
  // Keep the current horizontal column, but start every new result page at its first row.
  const table = useRef<HTMLTableElement>(null)
  useEffect(() => {
    const viewport = table.current?.parentElement
    if (viewport) viewport.scrollTop = 0
  }, [current, limit, filter, filters, sorts])
  const visible = matches.slice((current - 1) * limit, current * limit)
  const checked = visible.filter(row => selected.has(row.id)).length

  const allMatching = selectable && selectAllMatching && matches.length > 0 &&
    matches.every(row => selected.has(row.id))

  function toggle(items: T[], include: boolean) {
    const next = new Set(selected)
    for (const row of items) {
      if (include) next.add(row.id)
      else next.delete(row.id)
    }
    commit(next)
  }

  return (
    <div data-fjord-material={material} className="fj-data-table">
      <div className="fj-table-tools fj-pane">
        <input className="fj-input" type="search" aria-label={'Filter ' + caption}
          placeholder="Filter rows…" value={filter}
          onChange={event => { setFilter(event.target.value); setPage(1) }} />
        {facets.map(({key, label, value, options}) =>
          <label className="fj-table-filter" key={key}>
            Filter by {label}
            <select className="fj-input" value={value === undefined ? '' : options.indexOf(value)}
              onChange={event => {
                const next = new Map(filters)
                if (!event.target.value) next.delete(key)
                else next.set(key, options[Number(event.target.value)])
                setFilters(next)
                setPage(1)
              }}>
              <option value="">All</option>
              {options.map((option, index) => <option key={option} value={index}>{option || '(Blank)'}</option>)}
            </select>
          </label>)}
        {columnVisibility && columns.length > 0 && <details className="fj-table-columns">
          <summary>Columns</summary>
          {columns.map(({key, label}) => {
            const shown = displayed.some(col => col.key === key)
            return <label key={key}>
              <input type="checkbox" checked={shown} disabled={shown && displayed.length === 1}
                onChange={() => {
                  const next = new Set(columns.filter(col => !displayed.includes(col)).map(col => col.key))
                  if (shown) {
                    next.add(key)
                    setSorts(activeSorts.filter(sort => sort.key !== key))
                    setPage(1)
                  } else next.delete(key)
                  setHidden(next)
                }} />
              {label}
            </label>
          })}
        </details>}
        <span role="status">
          {matches.length} {matches.length === 1 ? 'row' : 'rows'}
          {selectable && ' · ' + selected.size + ' selected'}
        </span>
        {selectable && selectAllMatching && <button type="button" className="fj-table-action"
          disabled={!matches.length} onClick={() => toggle(matches, !allMatching)}>
          {allMatching ? 'Clear matching selection' : 'Select all matches'}
        </button>}
        {selectable && selected.size > 0 &&
          <button type="button" className="fj-table-action" onClick={() => commit(new Set())}>
            Clear selection
          </button>}
      </div>
      {multiSort && <div className="fj-table-sort">
        Hold Shift while sorting to add another column.
        {activeSorts.length > 0 && <button type="button" className="fj-table-action"
          onClick={() => { setSorts([]); setPage(1) }}>Clear sorting</button>}
      </div>}
      <Table caption={caption} ref={table}>
        <thead>
          <tr>
            {selectable && <th scope="col">
              <input type="checkbox" aria-label="Select all rows on this page"
                disabled={!visible.length} checked={!!checked && checked === visible.length}
                ref={node => { if (node) node.indeterminate = checked > 0 && checked < visible.length }}
                onChange={event => toggle(visible, event.target.checked)} />
            </th>}
            {displayed.map(({ key, label, sortable = true }) => {
              const priority = activeSorts.findIndex(sort => sort.key === key)
              const direction = priority < 0 ? undefined : activeSorts[priority].descending ? 'descending' : 'ascending'
              return <th key={key} scope="col" aria-sort={priority === 0 ? direction : undefined}>
                {sortable ? <button className="fj-table-action" type="button"
                  aria-description={multiSort && direction ? `Sort priority ${priority + 1}, ${direction}` : undefined}
                  onClick={event => {
                    const sort = { key, descending: direction === 'ascending' }
                    if (multiSort && event.shiftKey) {
                      const next = [...activeSorts]
                      if (priority < 0) next.push(sort)
                      else next[priority] = sort
                      setSorts(next)
                    } else setSorts([sort])
                    setPage(1)
                  }}>
                  {label} <span aria-hidden="true">{direction === 'ascending' ? '↑' : direction ? '↓' : '↕'}
                    {activeSorts.length > 1 && direction && priority + 1}</span>
                </button> : label}
              </th>
            })}
          </tr>
        </thead>
        <tbody>
          {visible.map(row =>
            <tr key={typeof row.id + ':' + row.id} data-selected={selectable && selected.has(row.id)}>
              {selectable && <td>
                <input type="checkbox" aria-label={'Select row ' + row.id} checked={selected.has(row.id)}
                  onChange={event => toggle([row], event.target.checked)} />
              </td>}
              {displayed.map(({ key, render }) =>
                <td key={key}>{render ? render(row) : String(row[key] ?? '—')}</td>)}
            </tr>)}
          {!visible.length && <tr><td colSpan={displayed.length + Number(selectable)}>
            {filter.trim() || facets.some(f => f.value !== undefined) ? 'No matching rows.' : 'No rows to display.'}
          </td></tr>}
        </tbody>
      </Table>
      <div className="fj-table-tools fj-pane">
        {sizes.length > 1 && <label className="fj-table-filter">
          Rows per page
          <select className="fj-input" value={limit}
            onChange={event => { setChosenSize(Number(event.target.value)); setPage(1) }}>
            {sizes.map(size => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>}
        <button className="fj-button" data-variant="secondary" type="button"
          disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <span aria-live="polite">Page {current} of {count}</span>
        <button className="fj-button" data-variant="secondary" type="button"
          disabled={current === count} onClick={() => setPage(current + 1)}>Next</button>
      </div>
    </div>
  )
}

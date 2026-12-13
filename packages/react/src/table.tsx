import { useEffect, useMemo, useState, type ComponentPropsWithRef, type ReactNode } from 'react'

export type TableProps = ComponentPropsWithRef<'table'> & { caption?: string }

export function Table({ caption, className, children, ...props }: TableProps) {
  return (
    <div className="fj-table-scroll" tabIndex={0} role="region"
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
  render?: (row: T) => ReactNode
}

export type DataTableProps<T extends Row> = {
  caption: string
  rows: readonly T[]
  columns: readonly DataColumn<T>[]
  pageSize?: number
  selectable?: boolean
  onSelectionChange?: (ids: T['id'][]) => void
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** IDs must be stable and unique. Search and sorting use the raw column values. */
export function DataTable<T extends Row>({
  caption, rows, columns, pageSize = 10, selectable = false, onSelectionChange,
}: DataTableProps<T>) {
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<{ key: DataColumn<T>['key'], descending: boolean }>()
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

  const matches = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase()
    const result = rows.filter(row => !query || columns.some(({ key }) =>
      String(row[key] ?? '').toLocaleLowerCase().includes(query)))
    if (sort && columns.some(col => col.key === sort.key && col.sortable !== false)) {
      result.sort((a, b) => {
        const x = a[sort.key]
        const y = b[sort.key]
        const order = typeof x === 'number' && typeof y === 'number'
          ? x - y : collator.compare(String(x ?? ''), String(y ?? ''))
        return sort.descending ? -order : order
      })
    }
    return result
  }, [rows, columns, filter, sort])

  const limit = Number.isFinite(pageSize) ? Math.max(1, Math.trunc(pageSize)) : 10
  const count = Math.max(1, Math.ceil(matches.length / limit))
  const current = Math.min(page, count)
  const visible = matches.slice((current - 1) * limit, current * limit)
  const checked = visible.filter(row => selected.has(row.id)).length

  function toggle(items: T[], include: boolean) {
    const next = new Set(selected)
    for (const row of items) {
      if (include) next.add(row.id)
      else next.delete(row.id)
    }
    commit(next)
  }

  return (
    <div className="fj-data-table">
      <div className="fj-table-tools">
        <input className="fj-input" type="search" aria-label={'Filter ' + caption}
          placeholder="Filter rows…" value={filter}
          onChange={event => { setFilter(event.target.value); setPage(1) }} />
        <span role="status">
          {matches.length} {matches.length === 1 ? 'row' : 'rows'}
          {selectable && ' · ' + selected.size + ' selected'}
        </span>
        {selectable && selected.size > 0 &&
          <button type="button" className="fj-table-action" onClick={() => commit(new Set())}>
            Clear selection
          </button>}
      </div>
      <Table caption={caption}>
        <thead>
          <tr>
            {selectable && <th scope="col">
              <input type="checkbox" aria-label="Select all rows on this page"
                disabled={!visible.length} checked={!!checked && checked === visible.length}
                ref={node => { if (node) node.indeterminate = checked > 0 && checked < visible.length }}
                onChange={event => toggle(visible, event.target.checked)} />
            </th>}
            {columns.map(({ key, label, sortable = true }) => {
              const direction = sortable && sort?.key === key
                ? sort.descending ? 'descending' : 'ascending' : undefined
              return <th key={key} scope="col" aria-sort={direction}>
                {sortable ? <button className="fj-table-action" type="button" onClick={() => {
                  setSort({ key, descending: direction === 'ascending' })
                  setPage(1)
                }}>
                  {label} <span aria-hidden="true">{direction === 'ascending' ? '↑' : direction ? '↓' : '↕'}</span>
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
              {columns.map(({ key, render }) =>
                <td key={key}>{render ? render(row) : String(row[key] ?? '—')}</td>)}
            </tr>)}
          {!visible.length && <tr><td colSpan={columns.length + Number(selectable)}>
            {filter.trim() ? 'No matching rows.' : 'No rows to display.'}
          </td></tr>}
        </tbody>
      </Table>
      <div className="fj-table-tools">
        <button className="fj-button" data-variant="secondary" type="button"
          disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <span aria-live="polite">Page {current} of {count}</span>
        <button className="fj-button" data-variant="secondary" type="button"
          disabled={current === count} onClick={() => setPage(current + 1)}>Next</button>
      </div>
    </div>
  )
}

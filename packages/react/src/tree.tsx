import type { MaterialProps } from './material.js'
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type TreeItem = {
  /** Unique across all levels of the tree. */
  id: string
  label: string
  children?: readonly TreeItem[]
}

export type TreeViewProps = MaterialProps & {
  label: string
  items: readonly TreeItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  expanded?: readonly string[]
  defaultExpanded?: readonly string[]
  onExpandedChange?: (expanded: string[]) => void
  className?: string
}

export function TreeView({
  material, label, items, value, defaultValue, onChange, expanded, defaultExpanded = [], onExpandedChange, className,
}: TreeViewProps) {
  const base = useId()
  const root = useRef<HTMLDivElement>(null)
  const search = useRef({query:'', time:0})
  const [selection, setSelection] = useState(defaultValue)
  const [branches, setBranches] = useState(defaultExpanded)
  const [cursor, setCursor] = useState<string>()
  const selected = value ?? selection
  const open = new Set(expanded ?? branches)

  // Use visible order for keyboard movement. Keep DOM focus on the tree so
  // updates from a controlled parent can remove the active node safely.
  const visible: TreeItem[] = []
  const indices = new Map<string, number>()
  const parents = new Map<string, TreeItem>()
  function visit(nodes: readonly TreeItem[], parent?: TreeItem) {
    for (const item of nodes) {
      if (parent) parents.set(item.id, parent)
      indices.set(item.id, visible.length)
      visible.push(item)
      if (item.children && open.has(item.id)) visit(item.children, item)
    }
  }
  visit(items)
  const index = (cursor !== undefined ? indices.get(cursor) : undefined)
    ?? (selected !== undefined ? indices.get(selected) : undefined) ?? 0
  const active = visible[index]
  const domId = (item: TreeItem) => base + '-' + indices.get(item.id)

  function move(item: TreeItem | undefined) {
    if (!item) return
    setCursor(item.id)
    root.current?.ownerDocument.getElementById(domId(item))?.firstElementChild?.scrollIntoView?.({block:'nearest', inline:'nearest'})
  }
  function select(item: TreeItem) {
    if (value === undefined) setSelection(item.id)
    onChange?.(item.id)
  }
  function update(next: Set<string>) {
    const ids = [...next]
    if (expanded === undefined) setBranches(ids)
    onExpandedChange?.(ids)
  }
  function toggle(item: TreeItem) {
    const next = new Set(open)
    if (next.has(item.id)) next.delete(item.id)
    else next.add(item.id)
    update(next)
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (!active || event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return
    const {key} = event
    const parent = parents.get(active.id)
    const branch = !!active.children?.length
    if (key.length !== 1 || key === ' ') search.current.query = ''
    switch (key) {
      case 'ArrowDown': move(visible[index + 1]); break
      case 'ArrowUp': move(visible[index - 1]); break
      case 'Home': move(visible[0]); break
      case 'End': move(visible.at(-1)); break
      case 'ArrowRight':
        if (branch && !open.has(active.id)) toggle(active)
        else move(active.children?.[0])
        break
      case 'ArrowLeft':
        if (branch && open.has(active.id)) toggle(active)
        else move(parent)
        break
      case 'Enter':
      case ' ': select(active); break
      case '*': {
        const next = new Set(open)
        for (const node of parent?.children ?? items) if (node.children?.length) next.add(node.id)
        update(next)
        break
      }
      default: {
        if (key.length !== 1) return
        const time = Date.now()
        const letter = key.toLowerCase()
        const previous = time - search.current.time < 600 ? search.current.query : ''
        const query = previous === letter ? letter : previous + letter
        search.current = {query, time}
        const start = query.length === 1 ? index + 1 : index
        for (let offset = 0; offset < visible.length; offset++) {
          const item = visible[(start + offset) % visible.length]
          if (item.label.toLowerCase().startsWith(query)) { move(item); break }
        }
      }
    }
    event.preventDefault()
  }
  function render(item: TreeItem): ReactNode {
    const branch = !!item.children?.length
    const showing = branch && open.has(item.id)
    return <div key={item.id} id={domId(item)} role="treeitem"
      aria-selected={selected === item.id} aria-expanded={branch ? showing : undefined}
      data-active={active === item}>
      <div className="fj-tree-row" onClick={event => {
        root.current?.focus({preventScroll:true})
        move(item)
        if (branch && (event.target as Element).closest('.fj-tree-toggle')) toggle(item)
        else select(item)
      }}>
        <span className="fj-tree-toggle" aria-hidden="true">
          {branch && <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
            stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>}
        </span>
        <span>{item.label}</span>
      </div>
      {showing && <div role="group">{item.children?.map(render)}</div>}
    </div>
  }

  if (!active) return <div data-fjord-material={material} className="fj-tree fj-pane" role="status">{label} · No items</div>
  return <div data-fjord-material={material} className={['fj-tree fj-pane', className].filter(Boolean).join(' ')} ref={root}
    role="tree" tabIndex={0} aria-label={label} aria-activedescendant={domId(active)}
    onFocus={() => setCursor(active.id)} onKeyDown={navigate} onBlur={() => { setCursor(undefined); search.current.query = '' }}>
    {items.map(render)}
  </div>
}

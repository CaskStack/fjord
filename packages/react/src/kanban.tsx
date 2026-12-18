import type { MaterialProps } from './material.js'
import { type DragEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { useReorder } from './motion.js'

export interface KanbanCard {
  id: string
  columnId: string
  title: string
  description?: string
  tag?: string
  assignee?: string
}

export interface KanbanBoardProps extends MaterialProps {
  label: string
  columns: readonly {id: string, title: string}[]
  /** Each column displays its cards in array order. IDs must be unique across the board. */
  cards?: readonly KanbanCard[]
  defaultCards?: readonly KanbanCard[]
  onChange?: (cards: KanbanCard[]) => void
  /** Let a card title toggle selection. Pass null to control an empty selection. */
  selectable?: boolean
  selectedId?: string | null
  defaultSelectedId?: string | null
  onSelectionChange?: (id: string | null) => void
  className?: string
}

type Target = { columnId: string, before?: string }

function destination(event: DragEvent<HTMLElement>, columnId: string): Target {
  const cards = event.currentTarget.querySelectorAll<HTMLElement>('[data-card]')
  for (const item of cards) {
    const {top, height} = item.getBoundingClientRect()
    if (event.clientY < top + height / 2) return {columnId, before:item.dataset.card}
  }
  return {columnId}
}

export function KanbanBoard({
  label, material, columns, cards, defaultCards = [], onChange, className,
  selectable, selectedId, defaultSelectedId = null, onSelectionChange,
}: KanbanBoardProps) {
  const [selected, select] = useState(defaultSelectedId)
  const selection = selectedId === undefined ? selected : selectedId
  function toggle(id: string) {
    const next = selection === id ? null : id
    if (selectedId === undefined) select(next)
    onSelectionChange?.(next)
  }
  const [local, setLocal] = useState(defaultCards)
  const [drag, setDrag] = useState<string | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [announcement, announce] = useState('')
  const [pending, setPending] = useState<{id:string, columnId:string, action:string, index:number} | null>(null)
  const moved = useRef<HTMLLIElement>(null)
  const key = useId()
  const reorder = useReorder<HTMLDivElement>()
  // During an animated move the old order stays on screen for one frame while the transition captures it.
  const items = reorder.hold(cards ?? local)
  const lanes = new Map(columns.map(column => [column.id, [] as KanbanCard[]]))
  if (lanes.size !== columns.length) throw new RangeError('Expected unique column IDs')
  const ids = new Set<string>()
  for (const card of items) {
    const lane = lanes.get(card.columnId)
    if (!lane) throw new RangeError('Unknown column for card ' + card.id)
    if (ids.has(card.id)) throw new RangeError('Expected unique card IDs')
    ids.add(card.id)
    lane.push(card)
  }

  // Reparenting a card removes its focused control. Restore it after a committed move.
  useLayoutEffect(() => {
    const request = pending
    if (!request || reorder.holding()) return
    setPending(null)
    if (!moved.current) return
    const lane = lanes.get(request.columnId)
    const card = lane?.[request.index]
    if (!lane || card?.id !== request.id) return
    const control = moved.current.querySelector<HTMLElement>('.fj-kanban-move ' + request.action + ':enabled')
      ?? moved.current.querySelector('select')
    control?.focus()
    const title = columns.find(column => column.id === request.columnId)?.title
    announce(card.title + ' moved to ' + title + ', position ' + (request.index + 1) + ' of ' + lane.length + '.')
  })

  // Changes read the newest cards, not the order held on screen during a move, so a quick second move still lands.
  // A step moves the card up or down its current lane.
  function move(id: string, place: Target | {step: -1 | 1}, action = 'select') {
    const all = cards ?? local
    const card = all.find(item => item.id === id)
    if (!card) return
    let columnId: string, before: string | undefined
    if ('step' in place) {
      columnId = card.columnId
      const lane = all.filter(item => item.columnId === columnId)
      const at = lane.indexOf(card) + place.step
      if (at < 0 || at >= lane.length) return
      before = lane[place.step < 0 ? at : at + 1]?.id
    } else ({columnId, before} = place)
    if (!lanes.has(columnId) || id === before) return
    const lane = all.filter(item => item.columnId === columnId)
    const remaining = lane.filter(item => item.id !== id)
    const index = before === undefined ? remaining.length : remaining.findIndex(item => item.id === before)
    if (index < 0 || lane[index] === card) return
    const next = all.filter(item => item.id !== id)
    next.splice(index === remaining.length ? next.length : next.indexOf(remaining[index]), 0, {...card, columnId})
    reorder.run(() => {
      setPending({id, columnId, action, index})
      if (cards === undefined) setLocal(next)
      onChange?.(next)
    })
  }

  function endDrag() {
    setDrag(null)
    setTarget(null)
  }

  return <div ref={reorder.root} data-fjord-material={material} className={['fj-kanban', className].filter(Boolean).join(' ')} role="group"
    aria-label={label} aria-describedby={key}>
    <span id={key} className="fj-kanban-hint">Drag cards or use the column menu and arrows to move them.</span>
    <div className="fj-kanban-columns">
      {columns.map((column, i) => {
        const lane = lanes.get(column.id)!
        const active = target?.columnId === column.id
        const heading = key + '-' + i
        return <section key={column.id} className="fj-pane" aria-labelledby={heading} data-column={column.id}
          data-target={active || undefined}
          onDragOver={event => {
            if (drag === null) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            const to = destination(event, column.id)
            if (!active || target?.before !== to.before) setTarget(to)
          }}
          onDragLeave={event => {
            if (active && (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))) setTarget(null)
          }}
          onDrop={event => {
            if (drag === null) return
            event.preventDefault()
            move(drag, destination(event, column.id))
            endDrag()
          }}>
          <div className="fj-kanban-header">
            <strong id={heading}>{column.title}</strong><span>{lane.length}</span>
          </div>
          {lane.length === 0 && <div className="fj-kanban-empty">No cards</div>}
          <ol role="list" data-append={active && target?.before === undefined || undefined}>
            {lane.map((card, j) => <li key={card.id} data-card={card.id} data-fj-reorder={card.id} draggable
              ref={pending?.id === card.id ? moved : null}
              data-before={active && target?.before === card.id || undefined}
              data-dragging={drag === card.id || undefined}
              onDragStart={event => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('application/x-fjord-card', card.id)
                setDrag(card.id)
              }} onDragEnd={endDrag}>
              <div className="fj-kanban-meta">
                {card.tag && <span>{card.tag}</span>}
                <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true" fill="currentColor">
                  {[4,9,14].map(y => <g key={y}><circle cx="5" cy={y} r="1.4"/><circle cx="11" cy={y} r="1.4"/></g>)}
                </svg>
              </div>
              {selectable ? <button className="fj-kanban-pick" type="button"
                aria-pressed={selection === card.id} onClick={() => toggle(card.id)}>
                {card.title}
              </button> : <strong>{card.title}</strong>}
              {card.description && <span className="fj-kanban-description">{card.description}</span>}
              {card.assignee && <span className="fj-kanban-owner">
                <span aria-hidden="true">{Array.from(card.assignee.trim())[0]}</span>{card.assignee}
              </span>}
              <div className="fj-kanban-move">
                <select aria-label={'Move ' + card.title + ' to'} value={column.id}
                  onChange={event => move(card.id, {columnId:event.target.value})}>
                  {columns.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}
                </select>
                <button type="button" aria-label={'Move ' + card.title + ' up'} disabled={j === 0}
                  onClick={() => move(card.id, {step:-1}, 'button:first-of-type')}>
                  <span aria-hidden="true">↑</span>
                </button>
                <button type="button" aria-label={'Move ' + card.title + ' down'} disabled={j === lane.length - 1}
                  onClick={() => move(card.id, {step:1}, 'button:last-of-type')}>
                  <span aria-hidden="true">↓</span>
                </button>
              </div>
            </li>)}
          </ol>
        </section>
      })}
    </div>
    <span className="fj-kanban-status" role="status">{announcement}</span>
  </div>
}

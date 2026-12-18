import type { MaterialProps } from './material.js'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useReorder } from './motion.js'

export interface DashboardLayoutItem {
  id: string
  wide?: boolean
  hidden?: boolean
}

export interface DashboardBuilderProps extends MaterialProps {
  label: string
  widgets: readonly {id: string, title: string, content: ReactNode}[]
  /** Array order sets widget order. Unknown or repeated entries are ignored. New widgets appear last. */
  layout?: readonly DashboardLayoutItem[]
  defaultLayout?: readonly DashboardLayoutItem[]
  onLayoutChange?: (next: DashboardLayoutItem[]) => void
  className?: string
}

export function DashboardBuilder({
  material, label, widgets, layout, defaultLayout = [], onLayoutChange, className,
}: DashboardBuilderProps) {
  const [local, setLocal] = useState(defaultLayout)
  const [editing, edit] = useState(false)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const [message, announce] = useState('')
  const [pending, request] = useState<{id:string, index:number, action:string} | null>(null)
  const moved = useRef<HTMLDivElement>(null)
  const key = useId()
  const reorder = useReorder<HTMLDivElement>()

  const catalog = new Map(widgets.map(widget => [widget.id, widget]))
  if (catalog.size !== widgets.length) throw new RangeError('Expected unique widget IDs')
  const placed = new Map<string, DashboardLayoutItem>()
  // During an animated move the old order stays on screen for one frame while the transition captures it.
  for (const item of reorder.hold(layout ?? local)) {
    if (catalog.has(item.id) && !placed.has(item.id)) placed.set(item.id, item)
  }
  for (const {id} of widgets) if (!placed.has(id)) placed.set(id, {id})
  const items = Array.from(placed.values())
  const visible = items.filter(item => !item.hidden)

  useLayoutEffect(() => {
    if (!pending || reorder.holding()) return
    request(null)
    if (visible[pending.index]?.id !== pending.id) return
    const panel = moved.current
    const control = panel?.querySelector<HTMLButtonElement>('[data-step="' + pending.action + '"]:enabled')
      ?? panel?.querySelector<HTMLButtonElement>('[data-step]:enabled')
    control?.focus()
    announce(catalog.get(pending.id)!.title + ' moved to position ' + (pending.index + 1) + ' of ' + visible.length + '.')
  })

  function update(next: DashboardLayoutItem[]) {
    if (layout === undefined) setLocal(next)
    onLayoutChange?.(next)
  }
  function change(id:string, patch:Partial<DashboardLayoutItem>) {
    update(items.map(item => item.id === id ? {...item, ...patch} : item))
  }
  function move(id:string, index:number, action = 'drag') {
    const from = visible.findIndex(item => item.id === id)
    if (from < 0 || !visible[index] || from === index) return
    const order = visible.slice()
    order.splice(index, 0, ...order.splice(from, 1))
    let slot = 0
    const next = items.map(item => item.hidden ? item : order[slot++])
    reorder.run(() => {
      request({id, index, action})
      update(next)
    })
  }
  function clearDrag() {
    setDrag(null)
    setOver(null)
  }

  return <section data-fjord-material={material} className={['fj-dashboard',className].filter(Boolean).join(' ')} aria-labelledby={key}>
    <div className="fj-dashboard-bar">
      <strong id={key}>{label}</strong>
      <button type="button" aria-expanded={editing} aria-controls={key+'-settings'}
        onClick={() => {clearDrag(); edit(!editing)}}>{editing ? 'Done' : 'Customize'}</button>
    </div>
    <div id={key+'-settings'} hidden={!editing}>
      <fieldset className="fj-dashboard-settings fj-pane">
        <legend>Visible widgets</legend>
        {widgets.map(({id,title}) => <label key={id}>
          <input type="checkbox" checked={!placed.get(id)!.hidden}
            onChange={event => change(id,{hidden:!event.currentTarget.checked})}/>{title}
        </label>)}
      </fieldset>
      <p>Drag a handle onto another widget or use the arrows. Full width spans both columns on wide screens.</p>
    </div>
    {!visible.length && <p>No widgets shown. Choose visible widgets in Customize.</p>}
    <div className="fj-dashboard-grid" ref={reorder.root}>
      {items.map(item => {
        const {id, wide, hidden} = item
        const {title, content} = catalog.get(id)!
        const index = visible.indexOf(item)
        return <div key={id} className="fj-dashboard-widget fj-pane" data-widget={id} data-fj-reorder={id} data-wide={!!wide}
          role="group" aria-label={title} hidden={hidden}
          ref={pending?.id === id ? moved : null}
          data-dragging={drag === id || undefined} data-target={over === id || undefined}
          onDragOver={event => {
            if (drag === null || drag === id) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setOver(id)
          }}
          onDragLeave={event => {
            if (over === id && (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))) setOver(null)
          }}
          onDrop={event => {
            if (drag === null) return
            event.preventDefault()
            move(drag,index)
            clearDrag()
          }}>
          <strong className="fj-dashboard-title">{title}</strong>
          {editing && <div className="fj-dashboard-tools">
            <span className="fj-dashboard-grip" draggable aria-hidden="true" title="Drag to reorder"
              onDragStart={event => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('application/x-fjord-widget',id)
                setDrag(id)
              }} onDragEnd={clearDrag}>
              <svg width="16" height="18" fill="currentColor">
                {[4,9,14].map(y => <g key={y}><circle cx="5" cy={y} r="1.5"/><circle cx="11" cy={y} r="1.5"/></g>)}
              </svg>
            </span>
            <button type="button" aria-label={'Full width · '+title} aria-pressed={!!wide}
              onClick={() => change(id,{wide:!wide})}>Full width</button>
            {[-1,1].map(step => {
              const name = 'Move '+title+(step < 0 ? ' earlier' : ' later')
              return <button key={step} type="button" data-step={step} disabled={!visible[index+step]}
                title={name} aria-label={name} onClick={() => move(id,index+step,String(step))}>
                <span aria-hidden="true">{step < 0 ? '↑' : '↓'}</span>
              </button>
            })}
          </div>}
          <div className="fj-dashboard-body">{content}</div>
        </div>
      })}
    </div>
    <span role="status" className="fj-dashboard-status">{message}</span>
  </section>
}

import type { MaterialProps } from './material.js'
import { useEffect, useId, useRef, useState } from 'react'
import { leave } from './motion.js'

export type NotificationItem = {
  id: string
  title: string
  detail?: string
  read?: boolean
}

export type NotificationCenterProps = MaterialProps & {
  label: string
  items?: readonly NotificationItem[]
  defaultItems?: readonly NotificationItem[]
  onChange?: (items: NotificationItem[]) => void
  className?: string
}

export function NotificationCenter({material, label, items, defaultItems = [], onChange, className}: NotificationCenterProps) {
  const [local, setLocal] = useState(defaultItems)
  const [onlyUnread, filter] = useState(false)
  const heading = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const exits = useRef(new Map<string, () => void>())
  const all = items ?? local
  // Changes that finish after an exit read the newest list, so two quick dismissals both land.
  const latest = useRef(all)
  latest.current = all
  const unread = all.filter(item => !item.read)
  const visible = onlyUnread ? unread : all
  // Unmounting mid-fade (say the panel holding the center closes) still reports what the user did.
  useEffect(() => () => { for (const finish of new Set(exits.current.values())) finish() }, [])
  function update(next: NotificationItem[], moveFocus: boolean) {
    if (moveFocus) toggle.current?.focus({preventScroll:true})
    latest.current = next
    if (items === undefined) setLocal(next)
    onChange?.(next)
  }
  // Rows that leave the list fade out first. The change commits after the fade, or at once with motion off.
  function remove(ids: readonly string[], change: (current: readonly NotificationItem[]) => NotificationItem[]) {
    toggle.current?.focus({preventScroll:true})
    const fresh = ids.filter(id => !exits.current.has(id))
    if (!fresh.length) return
    const rows = [...list.current?.children ?? []].filter(row => fresh.includes((row as HTMLElement).dataset.id ?? ''))
    for (const row of rows) row.setAttribute('inert', '')
    let cancel = () => {}, settled = false
    const finish = () => {
      if (settled) return
      settled = true
      cancel()
      for (const id of fresh) exits.current.delete(id)
      for (const row of rows) row.removeAttribute('inert')
      update(change(latest.current), false)
    }
    for (const id of fresh) exits.current.set(id, finish)
    cancel = leave(rows, finish)
  }
  return <section data-fjord-material={material} className={['fj-notifications fj-pane',className].filter(Boolean).join(' ')} aria-labelledby={heading}>
    <header>
      <strong id={heading}>{label}</strong>
      <span role="status">{unread.length} unread</span>
      <button type="button" ref={toggle} aria-pressed={onlyUnread} onClick={() => filter(!onlyUnread)}>Unread only</button>
      <button type="button" disabled={!unread.length}
        onClick={() => onlyUnread
          ? remove(unread.map(item => item.id), current => {
              // Only the rows the user saw fade out; items that arrive meanwhile stay unread.
              const seen = new Set(unread.map(item => item.id))
              return current.map(item => seen.has(item.id) ? {...item, read:true} : item)
            })
          : update(all.map(item => ({...item, read:true})), true)}>Mark all read</button>
    </header>
    {visible.length === 0 ? <p>{onlyUnread ? 'No unread notifications' : 'No notifications'}</p> :
      <ul ref={list}>{visible.map(item => {
        const action = item.read ? 'Mark unread' : 'Mark read'
        return <li key={item.id} data-id={item.id}>
          <div>
            {!item.read && <small>New</small>}
            <strong>{item.title}</strong>
            {item.detail && <p>{item.detail}</p>}
          </div>
          <button type="button" aria-label={action+' · '+item.title}
            onClick={() => onlyUnread && !item.read
              ? remove([item.id], current => current.map(entry => entry.id === item.id ? {...entry,read:true} : entry))
              : update(all.map(entry => entry.id === item.id ? {...entry,read:!entry.read} : entry),onlyUnread)}>{action}</button>
          <button type="button" aria-label={'Dismiss '+item.title}
            onClick={() => remove([item.id], current => current.filter(entry => entry.id !== item.id))}>Dismiss</button>
        </li>
      })}</ul>}
  </section>
}

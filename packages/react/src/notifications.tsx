import type { MaterialProps } from './material.js'
import { useId, useRef, useState } from 'react'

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
  const all = items ?? local
  const unread = all.filter(item => !item.read)
  const visible = onlyUnread ? unread : all
  function update(next: NotificationItem[], moveFocus: boolean) {
    if (moveFocus) toggle.current?.focus({preventScroll:true})
    if (items === undefined) setLocal(next)
    onChange?.(next)
  }
  return <section data-fjord-material={material} className={['fj-notifications fj-pane',className].filter(Boolean).join(' ')} aria-labelledby={heading}>
    <header>
      <strong id={heading}>{label}</strong>
      <span role="status">{unread.length} unread</span>
      <button type="button" ref={toggle} aria-pressed={onlyUnread} onClick={() => filter(!onlyUnread)}>Unread only</button>
      <button type="button" disabled={!unread.length}
        onClick={() => update(all.map(item => ({...item, read:true})), true)}>Mark all read</button>
    </header>
    {visible.length === 0 ? <p>{onlyUnread ? 'No unread notifications' : 'No notifications'}</p> :
      <ul>{visible.map(item => {
        const action = item.read ? 'Mark unread' : 'Mark read'
        return <li key={item.id}>
          <div>
            {!item.read && <small>New</small>}
            <strong>{item.title}</strong>
            {item.detail && <p>{item.detail}</p>}
          </div>
          <button type="button" aria-label={action+' · '+item.title}
            onClick={() => update(all.map(entry => entry.id === item.id ? {...entry,read:!entry.read} : entry),onlyUnread)}>{action}</button>
          <button type="button" aria-label={'Dismiss '+item.title}
            onClick={() => update(all.filter(entry => entry.id !== item.id),true)}>Dismiss</button>
        </li>
      })}</ul>}
  </section>
}

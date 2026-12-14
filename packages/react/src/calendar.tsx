import { morph } from '../../dom/morph.js'
import type { MaterialProps } from './material.js'
import { type DragEvent, useEffect, useId, useRef, useState } from 'react'

/** Calendar days use local YYYY-MM-DD. UTC arithmetic prevents DST from shifting a day. */
function today() {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const dateOf = (day: string) => new Date(day + 'T00:00:00Z')
const iso = (date: Date) => date.toISOString().slice(0, 10)
function valid(day: string) {
  const date = dateOf(day)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(+date) && iso(date) === day
}
function shift(day: string, offset: number) {
  const date = dateOf(day)
  date.setUTCDate(date.getUTCDate() + offset)
  return iso(date)
}
const first = (day: string) => day.slice(0, 8) + '01'
const weekday = (day: string) => (dateOf(day).getUTCDay() + 6) % 7
function month(day: string, offset: number) {
  const last = dateOf(day)
  last.setUTCMonth(last.getUTCMonth() + offset + 1, 0)
  last.setUTCDate(Math.min(last.getUTCDate(), dateOf(day).getUTCDate()))
  return iso(last)
}
const full = new Intl.DateTimeFormat('en', {timeZone: 'UTC', dateStyle: 'full'})
const period = new Intl.DateTimeFormat('en', {timeZone: 'UTC', month: 'long', year: 'numeric'})
const describe = (day: string) => full.format(dateOf(day))

export interface CalendarProps extends MaterialProps {
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  view?: 'month' | 'week'
  counts?: Readonly<Record<string, number>>
  /** Supply while dragging an event. Omit to leave day buttons as ordinary date selectors. */
  onDateDrop?: (day: string, event: DragEvent<HTMLButtonElement>) => void
}

export function Calendar({material, value, defaultValue, onChange, view = 'month', counts = {}, onDateDrop}: CalendarProps) {
  const [local, setLocal] = useState(defaultValue ?? today)
  const [target, setTarget] = useState<string | null>(null)
  const acceptingDrops = Boolean(onDateDrop)
  useEffect(() => {
    if (!acceptingDrops) setTarget(null)
  }, [acceptingDrops])
  const selected = value ?? local
  if (!valid(selected)) throw new RangeError('Expected a YYYY-MM-DD calendar date')
  const week = view === 'week'
  const anchor = week ? selected : first(selected)
  const start = shift(anchor, -weekday(anchor))
  const end = week ? shift(start, 6) : shift(month(anchor, 1), -1)
  const length = week ? 7 : Math.ceil((weekday(anchor) + dateOf(end).getUTCDate()) / 7) * 7
  const focused = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  useEffect(() => {
    if (restoreFocus.current) focused.current?.focus()
    restoreFocus.current = false
  }, [selected])
  function choose(day: string, keyboard = false) {
    if (!valid(day)) return
    restoreFocus.current = keyboard && day !== selected
    if (value === undefined) setLocal(day)
    onChange?.(day)
  }
  const step = (direction: number) => week ? shift(selected, 7 * direction) : month(selected, direction)
  const keys: Record<string, number> = {
    ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7,
    Home: -weekday(selected), End: 6 - weekday(selected),
  }
  const now = today()
  return (
    <div className="fj-calendar" data-fjord-material={material} role="group" aria-label="Calendar">
      <div className="fj-cal-period fj-pane">
        <button type="button" aria-label={'Previous ' + view} onClick={() => choose(step(-1))}>‹</button>
        <strong aria-live="polite">{week ? start + ' – ' + end : period.format(dateOf(anchor))}</strong>
        <button type="button" aria-label={'Next ' + view} onClick={() => choose(step(1))}>›</button>
      </div>
      <div className="fj-cal-days" data-dragging={acceptingDrops || undefined}>
        {['Mo','Tu','We','Th','Fr','Sa','Su'].map(name => <span aria-hidden="true" key={name}>{name}</span>)}
        {Array.from({length}, (_, i) => {
          const day = shift(start, i)
          const active = selected === day
          const count = counts[day] || 0
          return <button type="button" key={day} ref={active ? focused : null}
            aria-label={describe(day) + (count ? ', ' + count + (count === 1 ? ' event' : ' events') : '')}
            aria-pressed={active} aria-current={day === now ? 'date' : undefined}
            data-date={day} data-count={count > 0 ? count : undefined} data-drop-target={(acceptingDrops && target === day) || undefined}
            onDragOver={event => {
              if (!onDateDrop) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              setTarget(day)
            }}
            onDragLeave={() => setTarget(current => current === day ? null : current)}
            onDrop={event => {
              if (!onDateDrop) return
              event.preventDefault()
              setTarget(null)
              onDateDrop(day, event)
            }}
            data-outside={!week && (day < anchor || day > end) || undefined}
            tabIndex={active ? 0 : -1} onClick={() => choose(day)}
            onKeyDown={event => {
              if (Object.hasOwn(keys, event.key)) {
                const mirrored = (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.currentTarget.matches(':dir(rtl)')
                choose(shift(day, mirrored ? -keys[event.key] : keys[event.key]), true)
              } else if (event.key === 'PageUp' || event.key === 'PageDown') choose(step(event.key === 'PageUp' ? -1 : 1), true)
              else return
              event.preventDefault()
            }}>
            {Number(day.slice(-2))}
          </button>
        })}
      </div>
    </div>
  )
}

export interface ScheduleEvent { id: string; date: string; time: string; title: string }
export interface SchedulerProps extends MaterialProps {
  defaultDate?: string
  defaultView?: 'month' | 'week' | 'day' | 'agenda'
  /** Inclusive agenda window starting at the selected date. Defaults to all events. */
  defaultAgendaRange?: 'all' | 7 | 30
  defaultEvents?: ScheduleEvent[]
  events?: ScheduleEvent[]
  onEventsChange?: (events: ScheduleEvent[]) => void
}

export function Scheduler({material, defaultDate, defaultEvents = [], defaultView = 'month', defaultAgendaRange = 'all', events, onEventsChange}: SchedulerProps) {
  const [date, setDate] = useState(defaultDate ?? today)
  if (!valid(date)) throw new RangeError('Expected a YYYY-MM-DD calendar date')
  const [view, setView] = useState(defaultView)
  const [range, setRange] = useState(defaultAgendaRange)
  const [startTime, setStartTime] = useState('09:00')
  const timeline = useRef<HTMLDivElement>(null)
  const dayMode = useRef<HTMLButtonElement>(null)
  const [local, setLocal] = useState(defaultEvents)
  const items = events ?? local
  const [editing, setEditing] = useState<ScheduleEvent | null>(null)
  const [session, setSession] = useState(0)
  const [message, setMessage] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const instructions = useId()
  const [dragId, setDragId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const counts: Record<string, number> = {}
  for (const item of items) counts[item.date] = (counts[item.date] || 0) + 1
  const agenda = view === 'agenda'
  const day = view === 'day'
  const grid = !agenda && !day
  const step = day ? 1 : range === 'all' ? 0 : range
  const last = step && valid(shift(date, step - 1)) ? shift(date, step - 1) : '9999-12-31'
  const visible = items.filter(item => agenda
    ? range === 'all' || (item.date >= date && item.date <= last)
    : item.date === date)
    .sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time))
  const groups = new Map<string, ScheduleEvent[]>()
  if (!grid) for (const item of visible) {
    const key = agenda ? item.date : item.time.slice(0,2)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  const firstHour = visible[0]?.time.slice(0,2) ?? '09'
  useEffect(() => {
    const list = timeline.current
    if (!list) return
    const slot = list.children[Math.max(0, Number(firstHour) - 1)]
    if (slot) list.scrollTop = slot.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
  }, [date, view, firstHour])

  function open(item: ScheduleEvent | null, time = '09:00') {
    setStartTime(time)
    setEditing(item)
    setMessage('')
    setSession(current => current + 1)
  }
  useEffect(() => {
    if (session && dialog.current) {
      const panel=dialog.current
      const button=panel.ownerDocument.activeElement
      panel.showModal()
      morph(panel,button)
    }
  }, [session])
  function commit(next: ScheduleEvent[]) {
    dialog.current?.close()
    if (!events) setLocal(next)
    onEventsChange?.(next)
  }
  function move(day: string) {
    const item = visible.find(entry => entry.id === dragId)
    setDragId(null)
    if (!item || item.date === day) return
    setDate(day)
    commit(items.map(entry => entry.id === item.id ? {...entry, date: day} : entry))
    setAnnouncement(item.title + ' moved to ' + describe(day) + ' at ' + item.time)
  }
  function eventButton(item: ScheduleEvent) {
    return <button key={item.id} type="button" className="fj-cal-event"
      draggable={grid} aria-describedby={grid ? instructions : undefined}
      data-dragging={dragId === item.id || undefined}
      onDragStart={event => {
        if (!grid) return
        event.dataTransfer.effectAllowed = 'move'
        // Keep the event ID local. A drop in another scheduler cannot move this event.
        event.dataTransfer.setData('application/x-fjord-calendar', 'move')
        setAnnouncement('')
        setDragId(item.id)
      }}
      onDragEnd={() => setDragId(null)}
      onClick={() => open(item)}>
      {grid && <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true" fill="currentColor">
        <circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/>
        <circle cx="3" cy="9" r="1.5"/><circle cx="9" cy="9" r="1.5"/>
        <circle cx="3" cy="15" r="1.5"/><circle cx="9" cy="15" r="1.5"/>
      </svg>}
      <time dateTime={item.date + 'T' + item.time}>{item.time}</time>
      <span>{item.title}</span> Edit
    </button>
  }
  return <div className="fj-scheduler" data-fjord-material={material}>
    <div className="fj-cal-actions fj-pane">
      {(['month','week','day','agenda'] as const).map(mode =>
        <button type="button" key={mode} ref={mode === 'day' ? dayMode : undefined} aria-pressed={mode === view} onClick={() => setView(mode)}>
          {mode[0].toUpperCase() + mode.slice(1)}
        </button>)}
      <button type="button" className="fj-button" onClick={() => open(null)}>Add event</button>
    </div>
    {grid && <Calendar value={date} onChange={setDate} counts={counts} view={view}
      onDateDrop={dragId === null ? undefined : move}/>}
    {agenda && <label className="fj-cal-range">Agenda range
      <select className="fj-input" value={range} onChange={event => {
        const value = event.target.value
        setRange(value === 'all' ? 'all' : value === '7' ? 7 : 30)
      }}>
        <option value="all">All events</option>
        <option value="7">7 days</option>
        <option value="30">30 days</option>
      </select>
    </label>}
    {!grid && step > 0 ? <div className="fj-cal-period fj-cal-pager fj-pane">
      <button type="button" aria-label={day ? 'Previous day' : 'Previous range'}
        disabled={!valid(shift(date, -step))} onClick={() => setDate(shift(date, -step))}>‹</button>
      <strong aria-live="polite">{day ? describe(date) : date + ' – ' + last}</strong>
      <button type="button" aria-label={day ? 'Next day' : 'Next range'}
        disabled={!valid(shift(date, step))} onClick={() => setDate(shift(date, step))}>›</button>
    </div> : <strong aria-live="polite">{agenda ? 'All events' : describe(date)}</strong>}
    {!visible.length && <span>No events scheduled</span>}
    {grid && visible.length > 0 && <span className="fj-cal-hint" id={instructions}>
      Drag an event to a day or select Edit to change its date and time.
    </span>}
    <span className="fj-cal-announcement" role="status">{announcement}</span>
    {grid && visible.map(eventButton)}
    {day && <div className="fj-cal-timeline fj-pane" role="region" aria-label="Hourly schedule" tabIndex={0} ref={timeline}>
      {Array.from({length:24}, (_, index) => {
        const hour = String(index).padStart(2,'0')
        const time = hour + ':00'
        return <div className="fj-cal-slot" key={hour}>
          <button type="button" aria-label={'Add at ' + time} onClick={() => open(null, time)}>
            {time} <span aria-hidden="true">+</span>
          </button>
          <div>{groups.get(hour)?.map(eventButton)}</div>
        </div>
      })}
    </div>}
    {agenda && Array.from(groups, ([key, entries]) => <div className="fj-cal-group" key={key}>
      <button type="button" aria-label={'Show ' + describe(key)} onClick={() => {
        setDate(key)
        setView('day')
        dayMode.current?.focus()
      }}>{describe(key)} <span aria-hidden="true">›</span></button>
      {entries.map(eventButton)}
    </div>)}
    <dialog className="fj-cal-dialog fj-pane" ref={dialog} aria-labelledby={heading} onClose={() => setEditing(null)}>
      <form key={session} onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const title = String(fields.get('title')).trim()
        const day = String(fields.get('date'))
        const time = String(fields.get('time'))
        if (!title || !valid(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
          setMessage('Enter a title, a valid date and a time.')
          return
        }
        const item = {title, date:day, time, id:editing?.id ?? crypto.randomUUID()}
        setDate(day)
        commit(editing ? items.map(old => old.id === editing.id ? item : old) : [...items, item])
      }}>
        <strong id={heading}>{editing ? 'Edit event' : 'Add event'}</strong>
        <label>Title<input name="title" className="fj-input" maxLength={120} required defaultValue={editing?.title}/></label>
        <label>Date<input name="date" type="date" className="fj-input" required defaultValue={editing?.date ?? date}/></label>
        <label>Time<input name="time" type="time" className="fj-input" required defaultValue={editing?.time ?? startTime}/></label>
        {message && <span role="alert">{message}</span>}
        <div className="fj-cal-actions">
          <button className="fj-button" type="submit">Save event</button>
          <button className="fj-button" data-variant="secondary" type="button" onClick={() => dialog.current?.close()}>Cancel</button>
          {editing && <button className="fj-button" data-variant="secondary" type="button"
            onClick={() => commit(items.filter(item => item.id !== editing.id))}>Delete</button>}
        </div>
      </form>
    </dialog>
  </div>
}

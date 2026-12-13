import { useState } from 'react'
import { Button, Scheduler } from '@caskstack/fjord-react'

const launch = '2027-01-04'
const sample = [
  ['04','09:00','Winter release email'],
  ['04','12:30','Member preview'],
  ['04','16:00','Pickup reminder SMS'],
  ['05','10:30','Cellar notes'],
  ['07','11:00','Weekend tasting invitation'],
  ['07','14:00','Guest list review'],
  ['09','10:00','Tasting reminder SMS'],
  ['12','09:15','Reservation update'],
  ['18','12:15','Club renewal email'],
].map(([day,time,title],index)=>({id:String(index),date:'2027-01-'+day,time,title}))

export default function Schedule() {
  const [events, setEvents] = useState(sample)
  const [previous, setPrevious] = useState(null)
  const [anchor, setAnchor] = useState({date:launch,revision:0})
  const [notice, setNotice] = useState('')

  function change(next) {
    // Keep the old date so undo brings a moved or deleted event back into view.
    const before = events.find(item => !next.includes(item))
    const after = next.find(item => !events.includes(item))
    setPrevious({events, date:before?.date ?? after.date})
    setEvents(next)
    setNotice(after ? (before ? 'Event updated.' : 'Event added.') : 'Event deleted.')
  }

  function restore(snapshot) {
    setEvents(snapshot?.events ?? sample)
    setAnchor({date:snapshot?.date ?? launch, revision:anchor.revision+1})
    setPrevious(null)
    setNotice(snapshot ? 'Last change undone.' : 'Sample calendar restored.')
  }

  const dates = new Set(events.map(event=>event.date)).size
  return <section className="schedule-demo" aria-label="Campaign schedule">
    <div className="schedule-summary">
      <strong>{events.length} {events.length===1?'event':'events'} · {dates} {dates===1?'date':'dates'}</strong>
      <Button variant="secondary" disabled={!previous} onClick={()=>restore(previous)}>Undo</Button>
      <Button variant="secondary" onClick={()=>restore(null)}>Reset calendar</Button>
    </div>
    <Scheduler key={anchor.revision} defaultDate={anchor.date} defaultView="week"
      events={events} onEventsChange={change}/>
    <div className="schedule-footer">
      <span role="status">{notice}</span>
      <a href="#Scheduler">Scheduler reference</a>
    </div>
  </section>
}

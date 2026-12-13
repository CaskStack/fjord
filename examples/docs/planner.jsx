import { useState } from 'react'
import { Button, DataTable, DatePicker, DateRangePicker, TimePicker } from '@caskstack/fjord-react'

const seed = [
  ['Winter release','Email',4,'09:00',1250],
  ['Pickup reminder','SMS',4,'14:00',310],
  ['Member preview','Email',5,'10:00',680],
  ['Weekend tasting','SMS',7,'11:30',180],
  ['Cellar notes','Email',10,'09:15',2400],
  ['Reservation update','SMS',11,'10:30',156],
  ['Library collection','Email',14,'16:30',1180],
  ['Club renewal','Email',18,'12:15',470],
  ['Spring preview','Email',20,'09:00',940],
  ['Tasting reminder','SMS',21,'10:00',330],
  ['Winemaker dinner','Email',22,'14:00',810],
  ['Last seats','SMS',24,'15:00',85],
].map(([name,channel,day,time,audience],i) => ({
  id:i+1, name, channel, date:'2027-01-'+String(day).padStart(2,'0'), time, audience,
}))
const columns = [
  {key:'name',label:'Campaign'},
  {key:'channel',label:'Channel',filterable:true},
  {key:'date',label:'Date'},
  {key:'time',label:'Time'},
  {key:'audience',label:'Audience',render:row=>row.audience.toLocaleString('en-US')},
]
const empty = {start:'',end:''}

export default function Planner() {
  const [rows, update] = useState(seed)
  const [range, setRange] = useState(empty)
  const [selection, select] = useState([])
  const [change, record] = useState(null)
  const [revision, refresh] = useState(0)
  const visible = rows.filter(row => (!range.start || row.date >= range.start) && (!range.end || row.date <= range.end))
  const picked = visible.filter(row=>selection.includes(row.id))
  function reschedule(event) {
    event.preventDefault()
    if (!picked.length) return
    const form = new FormData(event.currentTarget)
    const date = form.get('date'), time = form.get('time')
    record({previous:rows, count:picked.length, date, time})
    update(rows.map(row => picked.includes(row) ? {...row,date,time} : row))
    setRange(empty)
    select([])
    refresh(n=>n+1)
  }
  function restore(previous) {
    update(previous)
    record(null)
    setRange(empty)
    select([])
    refresh(n=>n+1)
  }
  return <div className="plan-demo">
    <div className="plan-range fj-pane">
      <DateRangePicker label="Campaign dates" value={range} onChange={setRange}/>
      <Button variant="secondary" onClick={()=>setRange(empty)}>All dates</Button>
    </div>
    <p>Selections carry across pages and table filters. Changing the date range removes selections outside it.</p>
    <DataTable key={revision} caption="Campaign schedule" columns={columns} rows={visible}
      selectable columnVisibility multiSort selectAllMatching pageSize={5} pageSizeOptions={[5,10,20]}
      onSelectionChange={select}/>
    <form className="plan-edit fj-pane" key={'edit'+revision} onSubmit={reschedule}>
      <h2>Move campaigns</h2>
      <p>{picked.length ? picked.map(row=>row.name).join(' · ') : 'Select campaigns in the table to change their dates and times.'}</p>
      <div className="plan-fields">
        <DatePicker label="New date" name="date" defaultValue="2027-01-25" required/>
        <TimePicker label="Local time" name="time" defaultValue="09:30" step={900} required/>
        <Button type="submit" disabled={!picked.length}>Move selected ({picked.length})</Button>
      </div>
    </form>
    <div className="plan-result">
      <span role="status">{change && `Moved ${change.count} to ${change.date} at ${change.time}.`}</span>
      {change && <Button variant="secondary" onClick={()=>restore(change.previous)}>Undo move</Button>}
      <Button variant="secondary" onClick={()=>restore(seed)}>Reset planner</Button>
    </div>
  </div>
}

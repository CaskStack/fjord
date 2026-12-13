import LiquidDemo from './liquid.jsx'
import GlassCode from './glass-code.jsx'
import ReviewDemo from './activity.jsx'
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  FjordProvider, Popover, AppShell, GlassNav, CommandPalette, FloatingToolbar, MetricCard, BarChart, LineChart, Menu, Tabs, Drawer, Dialog, Collapsible,
  Avatar, Badge, Button, Checkbox, Progress, RadioGroup, Select, Switch,
  Textarea, DataTable, Scheduler,
} from '@caskstack/fjord-react'

const events = [
  { id: 'release', title: 'Winter release preview', date: '2026-12-08', time: '11:00' },
  { id: 'newsletter', title: 'December newsletter', date: '2026-12-14', time: '09:30' },
  { id: 'reminder', title: 'Pickup reminders', date: '2026-12-14', time: '15:00' },
  { id: 'club', title: 'Club tasting invitations', date: '2026-12-18', time: '12:30' },
]

const campaigns = [
  { id: 1, name: 'Welcome series', channel: 'Email', sent: 1840, clicks: 219 },
  { id: 2, name: 'Harvest weekend', channel: 'Email', sent: 3320, clicks: 390 },
  { id: 3, name: 'Pickup reminders', channel: 'SMS', sent: 690, clicks: 147 },
  { id: 4, name: 'Cellar notes', channel: 'Email', sent: 2150, clicks: 132 },
  { id: 5, name: 'Club renewal', channel: 'SMS', sent: 840, clicks: 112 },
  { id: 6, name: 'Winter release', channel: 'Email', sent: 2210, clicks: 425 },
  { id: 7, name: 'Library tasting', channel: 'SMS', sent: 310, clicks: 63 },
]

const columns = [
  { key: 'name', label: 'Campaign' },
  { key: 'channel', label: 'Channel', render: row => <Badge>{row.channel}</Badge> },
  { key: 'sent', label: 'Sent' },
  { key: 'clicks', label: 'Clicks' },
]

function Schedule() {
  return <>
    <p>Drag an event onto a date or open it to edit its date and time.</p>
    <Scheduler defaultDate="2026-12-14" defaultEvents={events} />
    <Collapsible label="Scheduler usage">
      <p>Use local dates and 24-hour times. To save changes outside the component, pass <code>events</code> and <code>onEventsChange</code> together.</p>
      <pre tabIndex={0}>{`const [events, setEvents] = useState([
  { id: '1', title: 'Newsletter', date: '2026-12-14', time: '09:30' }
])

<Scheduler defaultDate="2026-12-14"
  events={events} onEventsChange={setEvents} />`}</pre>
    </Collapsible>
  </>
}

function Analytics() {
  const [channel,setChannel] = useState('All')
  const filtered = campaigns.filter(row => channel === 'All' || row.channel === channel)
  const sum = key => filtered.reduce((n,row) => n + row[key],0)
  const data = filtered.map(row => ({label:row.name,value:row.clicks}))
  const series = [12,16,10,17,13,18,14].map((weight,i) => ({
    label:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],
    value: Math.round(sum('clicks') * weight / 100),
  }))
  return <>
    <div className="catalog-stats">
      <MetricCard label="Messages sent" value={sum('sent').toLocaleString()} />
      <MetricCard label="Clicks" value={sum('clicks').toLocaleString()} />
      <MetricCard label="Click rate" value={(sum('clicks')*100/sum('sent')).toFixed(1)+'%'} />
    </div>
    <LineChart title="Projected weekly clicks" data={series} description="Illustrative daily distribution based on the selected campaigns." />
    <BarChart title="Clicks by campaign" data={data} />
    <FloatingToolbar label="Filter by channel">
      {['All','Email','SMS'].map(c => <Button key={c} aria-pressed={channel===c}
        variant={channel===c?'primary':'secondary'} onClick={()=>setChannel(c)}>{c}</Button>)}
    </FloatingToolbar>
  </>
}

function Reports() {
  const [ids, setIds] = useState([])
  const rows = campaigns.filter(row => ids.includes(row.id))
  const total = key => rows.reduce((sum, row) => sum + row[key], 0).toLocaleString()
  return <>
    <DataTable caption="Campaigns" rows={campaigns} columns={columns}
      pageSize={5} selectable onSelectionChange={setIds} />
    <p role="status">{rows.length
      ? `Across all selected rows · ${total('sent')} sent · ${total('clicks')} clicks`
      : 'Select campaigns to compare combined totals across pages.'}</p>
    <Collapsible label="DataTable usage">
      <p>Give each row a stable, unique ID. Use numeric values for counts so that sorting works correctly.</p>
      <pre tabIndex={0}>{`<DataTable caption="Campaigns" selectable pageSize={5}
  rows={[{ id: 1, name: 'Welcome series', sent: 1840 }]}
  columns={[{ key: 'name', label: 'Campaign' }, { key: 'sent', label: 'Sent' }]}
  onSelectionChange={setIds} />`}</pre>
    </Collapsible>
  </>
}

function Controls() {
  const [message, setMessage] = useState('Your December pickup is ready. Join us at the tasting room this weekend.')
  const [signature, setSignature] = useState(true)
  const [greeting, setGreeting] = useState(false)
  const [channel, setChannel] = useState('Email')
  const [audience, setAudience] = useState('Club members')
  const text = (greeting ? 'Hi Alex, ' : '') + message + (signature ? '\n— North Coast' : '')
  return <>
    <div className="catalog-editor">
      <div>
        <Select label="Audience" value={audience} onChange={event => setAudience(event.target.value)}>
          <option>Club members</option>
          <option>Tasting room guests</option>
        </Select>
        <RadioGroup name="channel" label="Channel" value={channel} onValueChange={setChannel}
          options={['Email', 'SMS'].map(value => ({ value, label: value }))} />
        <Textarea label="Message" maxLength={240} value={message}
          onChange={event => setMessage(event.target.value)} />
        <Progress label="Message length" max={240} value={message.length} />
        <span>{message.length} / 240 characters</span>
        <Switch label="Personal greeting" checked={greeting} onChange={event => setGreeting(event.target.checked)} />
        <Checkbox label="Include signature" checked={signature} onChange={event => setSignature(event.target.checked)} />
      </div>
      <div className="catalog-preview">
        <strong>{channel} · {audience}</strong>
        <p>{text}</p>
        <Popover trigger="Scheduling help">Choose a date in Schedule, then select Add event. Edit an event to move it without dragging. All times use your local clock.</Popover>
        <Dialog trigger="Review draft" title="Draft preview">
          <Badge tone="success">Preview only</Badge>
          <p>{text}</p>
          <Button variant="secondary" onClick={event => event.currentTarget.closest('dialog').close()}>
            Back to editing
          </Button>
        </Dialog>
      </div>
    </div>
    <Collapsible label="Control usage">
      <p>Use native change events on inputs. RadioGroup passes the selected value directly.</p>
      <pre tabIndex={0}>{`<RadioGroup name="channel" label="Channel"
  options={[{ value: 'Email', label: 'Email' }, { value: 'SMS', label: 'SMS' }]}
  value={channel} onValueChange={setChannel} />`}</pre>
    </Collapsible>
  </>
}

function Catalog() {
  return <AppShell mainAs="div" header={
    <GlassNav label="Demo workspace">
      <strong>North Coast</strong>
      <CommandPalette shortcut items={[
        ...['Schedule','Reports','Analytics','Controls'].map(label=>({
          id:label,label:'Open '+label,onSelect:()=>{
            const tab = [...document.querySelectorAll('#catalog [role=tab]')].find(t=>t.textContent===label)
            tab?.click()
            tab?.focus()
          }
        })),
        {id:'theme',label:'Switch theme',onSelect:()=>document.getElementById('mode').click()},
      ]} />
      <Menu label="Docs">
        <a href="#studio">Orbs</a>
        <a href="#glass">Glass</a>
        <a href="#setup">Setup</a>
      </Menu>
      <Drawer trigger="Help" title="Workspace guide">
        <p>Use the arrow keys on the tabs to switch panels. Try adding an event, selecting report rows, or editing a draft.</p>
        <p>Examples use fictional data. Refresh the page to reset the workspace.</p>
      </Drawer>
      <Avatar name="Alex Reed" />
    </GlassNav>
  }>
    <Tabs label="Campaign workspace" items={[
      { label: 'Schedule', content: <Schedule /> },
      { label: 'Reports', content: <Reports /> },
      { label: 'Analytics', content: <Analytics /> },
      { label: 'Controls', content: <Controls /> },
    ]} />
  </AppShell>
}

createRoot(document.getElementById('catalog')).render(
  <FjordProvider><Catalog /></FjordProvider>
)
createRoot(document.getElementById('review-demo')).render(
  <FjordProvider material="glass"><ReviewDemo /></FjordProvider>
)

createRoot(document.getElementById('liquid-demo')).render(<LiquidDemo />)
createRoot(document.getElementById('glass-code')).render(<GlassCode />)

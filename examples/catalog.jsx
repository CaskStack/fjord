import {Chart} from '@caskstack/fjord-charts'
import {AssistedReport} from './assistant/assistant.jsx'
import Blocks from './blocks.jsx'
import {ReportBody,campaignReport,lastWeek} from '../packages/cli/starters/report.tsx'
import LiquidDemo from './liquid.jsx'
import GlassCode from './glass-code.jsx'
import ReviewDemo from './activity.jsx'
import {ReportCard, ReportDetail, ReportPeriod, SaveReport} from './report-motion.jsx'
import MotionGallery from './motion-gallery.jsx'
import React, { useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  FjordProvider, Popover, AppShell, GlassNav, CommandPalette, FloatingToolbar, Menu, Tabs, Drawer, Dialog, Collapsible,
  Avatar, Badge, Button, Checkbox, Progress, RadioGroup, Select, Switch,
  Textarea, DataTable, Scheduler,
} from '@caskstack/fjord-react'

const events = [
  { id: 'release', title: 'Winter release preview', date: '2026-12-08', time: '11:00' },
  { id: 'newsletter', title: 'December newsletter', date: '2026-12-14', time: '09:30' },
  { id: 'reminder', title: 'Pickup reminders', date: '2026-12-14', time: '15:00' },
  { id: 'club', title: 'Club tasting invitations', date: '2026-12-18', time: '12:30' },
]

const campaigns = campaignReport.rows.map(({id,name,group,amount,comparison})=>
  ({id,name,channel:group,sent:amount,clicks:comparison}))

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

const weeks = ['Last week','This week']
const channels = ['All','Email','SMS']
const storageKey = 'fjord-studio-report'
function readSaved() {
  try {
    const snapshot = JSON.parse(localStorage.getItem(storageKey))
    if (weeks.includes(snapshot?.period) && channels.includes(snapshot.channel)) return snapshot
  } catch {}
  return null
}
// Two earlier sample weeks in campaign order, as [messages sent, clicks].
const prior = [
  [[1530,172],[3020,405],[585,112],[2020,152],[810,99],[1980,394],[420,73]],
  lastWeek,
]
const metrics = [
  {label:'Messages sent', key:'sent'},
  {label:'Clicks', key:'clicks'},
  {label:'Click rate', key:'rate', percent:true},
]
function report(channel, week) {
  const rows = campaigns.map((row,i) => {
    const [sent,clicks] = prior[week]?.[i] ?? [row.sent,row.clicks]
    return {...row,sent,clicks,rate:clicks * 100 / sent}
  }).filter(row => channel === 'All' || row.channel === channel)
  const sum = key => rows.reduce((n,row) => n + row[key],0)
  return {rows, sent:sum('sent'), clicks:sum('clicks'), rate:sum('clicks') * 100 / sum('sent')}
}

function Analytics({active}) {
  const [channel,setChannel] = useState('All')
  const [motion,setMotion] = useState('liquid')
  const [period,setPeriod] = useState(weeks[1])
  const [saved,setSaved] = useState(readSaved)
  const [selected,select] = useState(null)
  const trigger = useRef(null)
  const week = weeks.indexOf(period) + 1
  const current = report(channel,week)
  const entries = rows=>rows.map(({id,name,channel,sent,clicks})=>({id,name,group:channel,amount:sent,comparison:clicks}))
  const selection = {...campaignReport,rows:entries(current.rows)}
  const previous = report(channel,week-1)
  // Cumulative shares keep the projected daily counts additive across filters.
  const series = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,i) => ({
    label,
    value: current.rows.reduce((total,{channel,clicks})=>{
      const shares = channel==='Email'
        ? (week===2?[0,10,28,37,56,69,87,100]:[0,14,25,43,55,76,90,100])
        : (week===2?[0,18,28,42,52,68,80,100]:[0,9,25,38,59,71,82,100])
      return total + Math.round(clicks*shares[i+1]/100) - Math.round(clicks*shares[i]/100)
    },0),
  }))
  function back() {
    select(null)
    trigger.current?.focus()
  }
  return <div data-fjord-motion={motion}>
    <div className="rm-row">
      <ReportPeriod options={weeks} value={period} onChange={setPeriod}/>
      <FloatingToolbar label="Filter by channel">
        {channels.map(c => <Button key={c} aria-pressed={channel===c}
          variant={channel===c?'primary':'secondary'} onClick={()=>setChannel(c)}>{c}</Button>)}
      </FloatingToolbar>
      <label className="rm-mode">Report motion <select value={motion} onChange={e=>setMotion(e.target.value)}>
        <option value="liquid">Default</option>
        <option value="reduced">Reduced</option>
        <option value="none">Off</option>
      </select></label>
    </div>
    <AssistedReport entry active={active} report={selection} other={entries(report(channel,week===1?2:1).rows)}
      group={channel} period={period} apply={setChannel}>
    <div className="catalog-stats rm-stagger">
      {metrics.map((metric,i) => <div key={metric.key} style={{'--order':i}}>
        <ReportCard label={metric.label} percent={metric.percent} value={current[metric.key]}
          previous={previous[metric.key]} selected={selected===metric} controls="metric-detail"
          onInspect={event=>{
            trigger.current = event.currentTarget
            select(selected===metric ? null : metric)
          }}/>
      </div>)}
    </div>
    <div id="metric-detail">
      {selected && <ReportDetail key={selected.key} label={selected.label} onBack={back}
        rows={current.rows.map(row=>[row.name,selected.percent ? row.rate.toFixed(1)+'%' : row[selected.key].toLocaleString('en-US')])}/>}
    </div>
    <div className="rm-row">
      <SaveReport key={period+channel} save={()=>{
        const snapshot = {period,channel,rows:current.rows}
        localStorage.setItem(storageKey,JSON.stringify(snapshot))
        setSaved(snapshot)
      }}/>
      {saved && (saved.period!==period || saved.channel!==channel) &&
        <button type="button" className="rm-button" onClick={()=>{
          setPeriod(saved.period)
          setChannel(saved.channel)
          document.querySelectorAll('#catalog .rm-period input')[weeks.indexOf(saved.period)].focus()
        }}>Restore {saved.channel} · {saved.period}</button>}
      <a href="#motion">Explore the Motion Gallery</a>
    </div>
    <Chart liquid finish="glow" config={{title:'Projected weekly clicks',kind:'area',labels:series.map(d=>d.label),
      series:[{name:'Projected clicks',values:series.map(d=>d.value),color:'#008573'}]}}/>
    <p>Illustrative daily distribution based on the selected campaigns.</p>
    <a href="#blocks">Explore all report blocks</a>
    <ReportBody dashboardLabel="Campaign analytics dashboard" account="North Coast" period={period} report={selection}/>
    </AssistedReport>
  </div>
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
  const [tab,setTab]=useState(location.hash==='#assistant'?2:0)
  React.useEffect(()=>{
    function visit(){
      if(location.hash==='#assistant') document.querySelectorAll('#catalog [role=tab]')[2].click()
    }
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[])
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
        <a href="#motion">Motion Gallery</a>
        <a href="#setup">Setup</a>
      </Menu>
      <Drawer trigger="Help" title="Workspace guide">
        <p>Use the arrow keys on the tabs to switch panels. Try adding an event, selecting report rows, or editing a draft.</p>
        <p>Examples use fictional data. Analytics saves one report snapshot in this browser. Refresh to reset the current view.</p>
      </Drawer>
      <Avatar name="Alex Reed" />
    </GlassNav>
  }>
    <Tabs defaultIndex={tab} onSelect={index=>{
      if(index!==2 && location.hash==='#assistant') history.replaceState(null,'','#workspace')
      setTab(index)
    }} label="Campaign workspace" items={[
      { label: 'Schedule', content: <Schedule /> },
      { label: 'Reports', content: <Reports /> },
      { label: 'Analytics', content: <Analytics active={tab===2} /> },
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

createRoot(document.getElementById('motion-gallery')).render(<MotionGallery />)

createRoot(document.getElementById('report-blocks')).render(<FjordProvider><Blocks/></FjordProvider>)

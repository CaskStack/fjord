import React, {useEffect, useState} from 'react'
import {RollingNumber} from '@caskstack/fjord-react'
import {PeriodSwitcher, type ChartPeriod} from '@caskstack/fjord-charts'
import {AnalyticsDashboard, DataGrid, GridActions, SmartForm, WorkspaceShell, queryGridRows,
  type GridQuery} from '@caskstack/fjord-workspace'

type Entry = {id:number, name:string, group:string, amount:number, comparison:number}
type Report = {title:string, category:string, measures:[string,string], rows:Entry[]}
type Sample = [string,string,number,number]

function sample(title:string, category:string, measures:Report['measures'], data:Sample[]):Report {
  return {title,category,measures,rows:data.map(([name,group,amount,comparison],i)=>({id:i+1,name,group,amount,comparison}))}
}

const reports = [
  sample('Campaigns','Campaign',['Sent','Clicks'],[
    ['Welcome series','Email',1840,219],['Harvest weekend','Email',3320,390],
    ['Pickup reminders','SMS',690,147],['Cellar notes','Email',2150,132],
    ['Club renewal','SMS',840,112],['Winter release','Email',2210,425],['Library tasting','SMS',310,63],
  ]),
  sample('Executive summary','Division',['Revenue ($)','Costs ($)'],[
    ['Cellar door','Retail',14500,8120],['Wine club','Direct',18340,9200],['Restaurant partners','Trade',9800,6470],
  ]),
  sample('Sales','Region',['Orders','Returns'],[
    ['Sonoma','West',230,5],['Portland','West',142,3],['Boston','East',85,2],['Brooklyn','East',210,4],
  ]),
  sample('Customers','Membership',['Members','New signups'],[
    ['Reserve','Club',402,21],['Collectors','Club',169,8],['Seasonal box','Subscription',284,15],
  ]),
  sample('Inventory','Wine',['Bottles','Reserved'],[
    ['Estate Pinot','Red',880,220],['Coastal Syrah','Red',615,58],['Valley Chardonnay','White',1080,430],
  ]),
  sample('Projects','Milestone',['Tasks','Completed'],[
    ['Label proofs','Design',16,12],['Winter lookbook','Design',24,13],['Club shipments','Operations',30,24],
  ]),
]
export const campaignReport = reports[0]
export const lastWeek = [[1640,203],[3200,414],[625,131],[2110,148],[900,118],[2140,472],[340,72]]
const weeks = ['Last week','This week']
const rowStyle = {display:'flex',flexWrap:'wrap',gap:12,alignItems:'center',marginBlock:16} as const
const total = (rows:readonly Entry[])=>rows.reduce((sum,r)=>sum+r.amount,0)
const number = new Intl.NumberFormat('en-US')

export function ReportHeader({report,period}:{report:Report,period:string}) {
  return <div style={rowStyle}>
    <h3 style={{margin:0,flex:'1 1 12rem'}}>{report.title} · {period}</h3>
    <strong>{report.measures[0]} <RollingNumber locales="en-US" value={total(report.rows)}/></strong>
  </div>
}

export function ActivityFeed({events}:{events:string[]}) {
  return <div className="fj-pane" style={{padding:16}}>
    <h4>Recent activity</h4>
    <ol>{events.map((event,i)=><li key={i}>{event}</li>)}</ol>
  </div>
}

export function ReviewPanel({report,apply}:{report:Report,apply:(group:string)=>void}) {
  const leader=report.rows.reduce((a,b)=>a.amount>b.amount?a:b)
  return <div className="fj-pane" style={{padding:16}}>
    <h4>Quick filter · top record</h4>
    <p>{leader.name} leads with {number.format(leader.amount)} {report.measures[0].toLowerCase()}.</p>
    <button type="button" className="fj-button" onClick={()=>apply(leader.group)}>Show {leader.group} only</button>
  </div>
}

function Records({report,remote}:{report:Report,remote:boolean}) {
  const [query,setQuery]=useState<GridQuery>({page:0,pageSize:2,filters:{},sort:[]})
  const {page,pageSize}=query
  const matches=queryGridRows(report.rows,query)
  const server=remote ? {page,pageSize,total:matches.length,onQuery:setQuery} : undefined
  const rows=remote ? matches.slice(page*pageSize,(page+1)*pageSize) : report.rows
  const columns=[{key:'name',label:report.category,width:200},{key:'group',label:'Group'},
    {key:'amount',label:report.measures[0]},{key:'comparison',label:report.measures[1]}]
  return <DataGrid label={report.title+' records'} rows={rows} columns={columns} server={server}
    height={Math.min(352,44*(rows.length+1))}
    actions={(selected,cols)=><div aria-live="polite">
      <p>{remote?'Current page only · page '+(page+1):'All matching grid rows'} · {selected.length} of {report.rows.length} records.
        {' '}Grid filters affect these downloads only.</p>
      {selected.length>0 && <GridActions rows={selected} columns={cols} title={report.title+(remote?'-page-'+(page+1):'')}/>}
    </div>}/>
}

// Both the campaign tab and the standalone workspace pass an already filtered selection.
export function ReportBody({report,account,period,dashboardLabel}:{report:Report,account:string,period:string,dashboardLabel?:string}) {
  const [remote,setRemote]=useState(false)
  const [first,second]=report.measures
  const labels=report.rows.map(r=>r.name)
  return <>
    <p>Zoom changes the plot only. Chart downloads keep the whole report selection.</p>
    <AnalyticsDashboard label={dashboardLabel ?? report.title+' dashboard'} rangeControls={false}
      storageKey={'fjord.layout.'+JSON.stringify([account,report.title])}
      labels={labels} series={[{name:first,values:report.rows.map(r=>r.amount)},{name:second,values:report.rows.map(r=>r.comparison)}]}
      defaultWidgets={[
        {id:'total',kind:'total',title:first+' total',series:first},
        {id:'average',kind:'average',title:second+' per '+report.category.toLowerCase(),series:second},
        {id:'distribution',kind:'grouped-bar',title:second+' by '+report.category.toLowerCase(),series:second,wide:true,brush:true,glow:true,liquid:true},
      ]}/>
    <div style={rowStyle}>
      <strong>{report.title} records · {period}</strong>
      <label><input type="checkbox" checked={remote} onChange={e=>setRemote(e.target.checked)}/> Simulate remote pages</label>
    </div>
    <Records key={JSON.stringify([account,period,labels,remote])} report={report} remote={remote}/>
  </>
}

type AssistantSlot = {Assistant?:React.ComponentType<{
  report:Report,other:Entry[],period:string,group:string,apply:(group:string)=>void,children:React.ReactNode
}>}
function PlainReport({children}:{children:React.ReactNode}) {return <>{children}</>}

function Explorer({source,account,log,Assistant=PlainReport}:AssistantSlot & {source:Report,account:string,log:(message:string)=>void}) {
  const [group,setGroup]=useState('All')
  const [week,setWeek]=useState(weeks[1])
  const [state,setState]=useState('ready')
  useEffect(()=>{
    if(state!=='loading') return
    const timer=setTimeout(()=>setState('ready'),650)
    return ()=>clearTimeout(timer)
  },[state,week,group])
  const groups=['All',...new Set(source.rows.map(r=>r.group))]
  const selections=weeks.map((_,index)=>source.rows.map((r,i)=>{
    if(index===1) return r
    const [amount,comparison]=source===reports[0] ? lastWeek[i] :
      [Math.round(r.amount*(.87+i*.04)),Math.round(r.comparison*.93)]
    return {...r,amount,comparison}
  }).filter(r=>group==='All'||r.group===group))
  const report={...source,rows:selections[weeks.indexOf(week)]}
  const periods:ChartPeriod[]=weeks.map((id,i)=>({id,label:id,config:{
    title:source.measures[0]+' by '+source.category.toLowerCase(),kind:'area',
    labels:selections[i].map(r=>r.name),series:[{name:source.measures[0],values:selections[i].map(r=>r.amount)}],
  }}))
  function filter(value:string) {
    setGroup(value)
    log(source.title+' · group changed to '+value)
  }
  return <>
    <div style={rowStyle}>
      <label>Report group <select className="fj-input" value={group} onChange={e=>filter(e.target.value)}>
        {groups.map(name=><option key={name}>{name}</option>)}
      </select></label>
      <label>Sample response <select className="fj-input" value={state} onChange={e=>setState(e.target.value)}>
        <option value="ready">Available</option><option value="loading">Slow connection</option>
        <option value="empty">No results</option><option value="error">Connection error</option>
      </select></label>
    </div>
    {state==='ready' ? <>
      <Assistant report={report} period={week} group={group} other={selections[1-weeks.indexOf(week)]} apply={filter}>
      <ReportHeader report={report} period={week}/>
      <PeriodSwitcher liquid finish="glow" label="Reporting period" periods={periods} value={week}
        onChange={id=>{setWeek(id);log(source.title+' · selected '+id)}}/>
      <ReportBody report={report} account={account} period={week}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,16rem),1fr))',gap:12,marginTop:20}}>
        {group==='All' ? <ReviewPanel report={report} apply={filter}/> :
          <button type="button" className="fj-button" onClick={()=>filter('All')}>Clear group filter</button>}
        <ActivityFeed events={[week+' · '+report.rows.length+' records loaded',group+' · '+number.format(total(report.rows))+' '+source.measures[0]]}/>
      </div>
      </Assistant>
    </> : state==='loading' ? <p role="status">Loading report…</p> :
      <div role={state==='error'?'alert':'status'}>
        <p>{state==='error'?'Could not load report.':'No matching records.'}</p>
        <button type="button" className="fj-button" onClick={()=>setState('loading')}>Retry report</button>
      </div>}
  </>
}

export default function ReportWorkspace({Assistant}:AssistantSlot={}) {
  const [account,setAccount]=useState('North Coast')
  const [title,setTitle]=useState('Tasting room')
  const [current,navigate]=useState('#campaigns')
  const [events,setEvents]=useState(['Campaigns · weekly data imported','Inventory · cellar count reconciled'])
  const items=[...reports.map(r=>r.title),'Activity','Settings'].map(label=>({label,href:'#'+label.toLowerCase().replaceAll(' ','-')}))
  const source=reports[items.findIndex(item=>item.href===current)]
  function log(message:string) { setEvents(prev=>[message,...prev].slice(0,12)) }
  return <WorkspaceShell label={title} mainAs="div" items={items} current={current}
    onNavigate={href=>{navigate(href);log('Opened '+items.find(i=>i.href===href)?.label)}}
    actions={<label>Account <select className="fj-input" value={account} onChange={e=>setAccount(e.target.value)}>
      <option>North Coast</option><option>River Valley</option>
    </select></label>}>
    {source ? <Explorer Assistant={Assistant} key={account+current} source={source} account={account} log={log}/> :
      current==='#activity' ? <ActivityFeed events={events}/> :
      <SmartForm label="Settings" steps={[{title:'Workspace settings',fields:[{name:'title',label:'Workspace name',required:true}]}]}
        initialValues={{title}} submitLabel="Apply for this session"
        onSubmit={values=>{setTitle(String(values.title).trim());log('Updated workspace name');navigate('#campaigns')}}/>}
  </WorkspaceShell>
}

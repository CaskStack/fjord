import ChartGallery from './charts.jsx'
import {useState, useRef} from 'react'
import {
  DashboardBuilder, CommandCenter, GlassRail, GlassFloatingPanel, GlassSegmentedControl,
  TrendChart, DonutChart, AssistantChat, ThinkingOrb,
} from '@caskstack/fjord-react'

const reports = {
  7: {labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    email:[8,11,7,15,9,10,12], sms:[5,3,6,9,7,8,10], delivered:[900,300]},
  30: {labels:['1–5','6–10','11–15','16–20','21–25','26–30'],
    email:[92,78,105,110,95,70], sms:[34,26,27,39,31,43], delivered:[4000,1000]},
}
const sum = list => list.reduce((a,b) => a+b,0)
const format = n => n.toLocaleString('en-US')
const rate = (clicks, delivered) => Number((clicks*100/delivered).toFixed(1))+'%'
const initial = [{id:'trend',wide:true},{id:'channels'},{id:'detail'}]
const storage = 'fjord.dashboard.layout.v1'
function restore() {
  try {
    const layout = JSON.parse(localStorage.getItem(storage))
    if (Array.isArray(layout) && layout.length === initial.length &&
        initial.every(widget=>layout.some(item=>item?.id === widget.id))) {
      return layout.map(({id,wide,hidden})=>({id,wide:wide===true,hidden:hidden===true}))
    }
  } catch {}
  return initial
}

export default function Dashboard() {
  const [period, setPeriod] = useState('7')
  const [layout, setLayout] = useState(restore)
  const [notice, setNotice] = useState('')
  const [selected, select] = useState(0)
  const assistant = useRef(null)
  const [voice, setVoice] = useState('off')
  function ask() { assistant.current.querySelector('textarea').focus() }
  const report = reports[period]
  const series = [{label:'Email',values:report.email},{label:'SMS',values:report.sms}]
  const channels = series.map(({label,values},i) => ({label,value:sum(values),delivered:report.delivered[i]}))
  const delivered = sum(report.delivered)
  const clicks = sum(channels.map(c=>c.value))
  const current = channels[selected]
  function save(next) {
    setLayout(next)
    try {
      localStorage.setItem(storage,JSON.stringify(next))
      setNotice('Layout saved on this device.')
    } catch { setNotice('Layout changes last until reload.') }
  }
  function exportReport() {
    const lines = ['days,channel,delivered,clicks',...channels.map(c=>[period,c.label,c.delivered,c.value].join(','))]
    const link = document.createElement('a')
    link.download = 'campaign-'+period+'d.csv'
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/csv'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  function respond(question,{signal,update}) {
    setVoice('off')
    update({status:'Reading the '+period+'-day report'})
    const summary = 'Over '+period+' days, '+format(delivered)+' deliveries generated '+format(clicks)+' clicks ('+rate(clicks,delivered)+').'
    const breakdown = channels.map(c=>c.label+' had '+format(c.value)+' clicks from '+format(c.delivered)+' deliveries ('+rate(c.value,c.delivered)+').').join(' ')
    const answer = /channel|sms|email|compare/i.test(question) ? summary+' '+breakdown :
      /click|rate|deliver|report|summar/i.test(question) ? summary :
      'This local demo can summarize the sample report or compare email and SMS. Try one of the suggested questions.'
    return new Promise((resolve,reject)=>{
      const parts = answer.match(/\S+\s*/g)
      let count = 0
      function advance() {
        count += 3
        if (count >= parts.length) return resolve(answer)
        update({status:'Writing reply',partial:parts.slice(0,count).join('')})
        timer = setTimeout(advance,100)
      }
      let timer = setTimeout(advance,600)
      signal.addEventListener('abort',()=>{ clearTimeout(timer); reject(signal.reason) },{once:true})
    })
  }
  const actions = [
    ...['7','30'].map(days=>({id:days,label:'Show last '+days+' days',contexts:[days==='7'?'30':'7'],onSelect:()=>setPeriod(days)})),
    ...layout.filter(item=>item.hidden).map(item=>({id:item.id,label:'Restore '+({trend:'click trend',channels:'channel mix',detail:'channel detail'})[item.id],
      contexts:['custom'],onSelect:()=>save(layout.map(w=>w===item?{...w,hidden:false}:w))})),
    {id:'csv',label:'Download report CSV',onSelect:exportReport},
    {id:'chat',label:'Ask the assistant',onSelect:ask},
    {id:'reset',label:'Reset widget layout',onSelect:()=>save(initial)},
  ]
  const widgets = [
    {id:'trend',title:'Click trend',content:<TrendChart key={period} label={period==='7'?'Daily clicks':'Clicks per five days'} labels={report.labels} series={series}/>},
    {id:'channels',title:'Channel mix',content:<DonutChart label="Share of clicks" data={channels} selected={selected} onSelect={select}/>},
    {id:'detail',title:'Channel detail',content:<div className="report-detail" aria-live="polite">
      <strong>{current.label}</strong>
      <b>{rate(current.value,current.delivered)}</b>
      <span>Click rate</span>
      <p>{format(current.value)} clicks from {format(current.delivered)} deliveries.</p>
      <button className="fj-button" data-variant="secondary" onClick={()=>select(1-selected)}>Inspect {channels[1-selected].label}</button>
    </div>},
  ]
  return <div className="report-demo">
    <div className="report-banner fj-pane">
      <div>
        <GlassSegmentedControl label="Reporting period" options={[{label:'7 days',value:'7'},{label:'30 days',value:'30'}]} value={period} onChange={setPeriod}/>
        <dl>{[['Delivered',format(delivered)],['Clicks',format(clicks)],['Click rate',rate(clicks,delivered)]].map(([name,value])=>
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <GlassRail label="Campaign tools" current="#dashboard" items={[{label:'Dashboard',href:'#dashboard'},{label:'Planner',href:'#planner'},{label:'Composer',href:'#composer'}]}/>
    </div>
    <div className="report-actions">
      <CommandCenter activeContexts={[period,'custom']} items={actions} trigger="Report actions"/>
      <GlassFloatingPanel label="Report guide" trigger="How it works" align="end">
        <p>Click rate is clicks divided by deliveries. Select a channel to update its detail card.</p>
        <p>Choose Customize to hide, resize or move widgets. Report actions lets you restore them or download the sample totals.</p>
      </GlassFloatingPanel>
      <button className="fj-button" data-variant="secondary" type="button" onClick={ask}>
        <span aria-hidden="true"><ThinkingOrb appearance="aurora" size={24}/></span>Ask about this report
      </button>
      <small role="status">{notice}</small>
    </div>
    <DashboardBuilder label="Performance" widgets={widgets} layout={layout} onLayoutChange={save}/>
    <div ref={assistant}>
      <h2>Explore the report</h2>
      <p>Replies use local sample data. No AI service receives your messages. Select the orb to change its appearance.</p>
      <p>Preview voice states without using your microphone.</p>
      <GlassSegmentedControl label="Voice preview" options={[{label:'Off',value:'off'},{label:'Listening',value:'listening'},{label:'Speaking',value:'speaking'}]}
        value={voice} onChange={setVoice}/>
      <AssistantChat voice={voice==='off' ? undefined : {state:voice,amplitude:voice==='listening' ? .4 : .8}}
        label="Report assistant" suggestions={['Summarize the report','Compare channels']} respond={respond}/>
    </div>
    <ChartGallery/>
  </div>
}

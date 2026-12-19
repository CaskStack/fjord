import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AssistedReport} from './assistant.jsx'
import {groups,periods,selection} from './sample.mjs'

function App(){
  const [period,setPeriod]=useState(periods[0])
  const [group,setGroup]=useState(groups[0])
  const data=selection(period,group)
  return <>
    <div className="ra-tools">
      <label>Week <select className="fj-input" value={period} onChange={e=>setPeriod(e.target.value)}>
        {periods.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Channel <select className="fj-input" value={group} onChange={e=>setGroup(e.target.value)}>
        {groups.map(item=><option key={item}>{item}</option>)}</select></label>
    </div>
    <AssistedReport {...data} apply={setGroup}>
      <div className="ra-result"><table>
        <caption>{period} · {group}</caption>
        <thead><tr><th>Campaign</th><th>Sent</th><th>Clicks</th></tr></thead>
        <tbody>{data.report.rows.map(r=><tr key={r.name}><th>{r.name}</th><td>{r.amount}</td><td>{r.comparison}</td></tr>)}</tbody>
      </table></div>
    </AssistedReport>
  </>
}
createRoot(document.querySelector('#app')).render(<App/>)

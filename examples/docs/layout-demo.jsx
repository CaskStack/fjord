import {useState} from 'react'
import {WorkspaceShell} from '@caskstack/fjord-workspace'

const links = [
  {label:'Overview', href:'#overview'},
  {label:'Reports', href:'#reports', children:[
    {label:'Revenue', href:'#revenue'},
    {label:'Retention', href:'#retention'},
  ]},
  {label:'Members', href:'#members'},
]
const stats = {
  '#overview':['Active subscriptions','184','Across three wine clubs'],
  '#reports':['Shipments','236','Club orders shipped this month'],
  '#revenue':['Club revenue','$24,780','Up 8% from last month'],
  '#retention':['Renewal rate','93%','171 of 184 subscriptions renewed'],
  '#members':['New members','16','Joined this month'],
}
export default function LayoutDemo() {
  const [page,setPage] = useState('#revenue')
  const [title,metric,detail] = stats[page]
  return <section aria-label="Layout demo">
    <WorkspaceShell mainAs="div" label="Wine club" items={links} current={page}
      onNavigate={setPage} storageKey="fjord.docs.club.sidebar"
      actions={<button className="fj-button" type="button" onClick={()=>setPage('#overview')}>Overview</button>}>
      <div className="fj-card">
        <strong>{title}</strong>
        <div style={{fontSize:'clamp(1.75rem,7cqi,3rem)',fontWeight:650,letterSpacing:'-.04em'}}>{metric}</div>
        <small>{detail}</small>
      </div>
    </WorkspaceShell>
  </section>
}

import { createRoot } from 'react-dom/client'
import { DashboardBuilder, DonutChart, MetricCard } from '@caskstack/fjord-react'

const period = document.getElementById('period')
const root = createRoot(document.getElementById('dashboard'))

function Dashboard({report}) {
  const total = report.Email + report.SMS
  const rate = total ? (report.visits / total * 100).toFixed(1) + '%' : '—'
  const channels = ['Email', 'SMS'].map(label => ({label, value: report[label]}))
  return <DashboardBuilder label="Campaign results" widgets={[
    {id:'reach', title:'Reach', content:<MetricCard label="Delivered" value={total.toLocaleString()}/>},
    {id:'traffic', title:'Traffic', content:<MetricCard label={'Visits · '+rate+' visit rate'} value={report.visits.toLocaleString()}/>},
    {id:'channels', title:'Delivery by channel', content:<DonutChart label="Channels" data={channels}/>},
  ]} defaultLayout={[{id:'reach'}, {id:'traffic'}, {id:'channels', wide:true}]} />
}

function render() {
  root.render(<Dashboard report={window.reports[period.value]} />)
}
period.addEventListener('change', render)
render()

import {useState} from 'react'
import {Chart} from '@caskstack/fjord-charts'

const months = ['Jan','Feb','Mar','Apr','May','Jun']
const orders = [
  {name:'Tasting room',values:[58,76,65,112,107,139]},
  {name:'Online',values:[82,70,103,86,118,96]},
]
const total = {name:'Orders',values:months.map((_,i)=>orders[0].values[i]+orders[1].values[i])}
const sales = {
  kind:'sparkline',title:'Net sales ($)',labels:months,
  series:[{name:'Sales',values:[16400,18300,17100,24200,29400,27600]}],
}
const campaigns = ['Library release','Club weekend','Spring pairings','Cellar tour','Summer wines']
const engagement = [
  {name:'Clicks',values:[84,205,231,132,186]},
  {name:'Orders',values:[17,34,24,8,28]},
]

const examples = [
  ['grouped-bar','Grouped bars','Orders by channel',months,orders],
  ['stacked-bar','Stacked bars','Monthly order mix',months,orders],
  ['area','Area','Monthly orders',months,[total]],
  ['stacked-area','Stacked area','Orders by channel',months,orders],
  ['sparkline','Sparkline','Order trend',months,[total]],
  ['combo','Combination','Orders against target',months,[total,{name:'Target',values:[150,160,170,180,205,240]}]],
  ['heatmap','Heatmap','Order volume by channel',months,orders],
  ['gauge','Gauge','Club renewal rate',['Renewed'],[{name:'Percent',values:[84]}]],
  ['scatter','Scatter','Campaign clicks and orders',campaigns,engagement],
  ['bubble','Bubble','Campaign results by audience size',campaigns,[...engagement,{name:'Recipients',values:[840,1260,3200,1980,2300]}]],
  ['funnel','Funnel','Online checkout',['Cart','Shipping','Payment','Order'],[{name:'Shoppers',values:[286,210,164,96]}]],
  ['waterfall','Waterfall','Wine club membership',['January','Joined','Returned','Cancelled'],[{name:'Members',values:[280,76,24,-41]}]],
  ['treemap','Treemap','Sales by variety',['Pinot noir','Chardonnay','Syrah','Riesling','Merlot'],[{name:'Sales ($)',values:[11800,7200,4800,2400,1400]}]],
  ['sankey','Sankey','Online orders by referral and delivery',[
    'Email → Pickup','Email → Ship','Search → Pickup','Search → Ship','Social → Ship',
  ],[{name:'Orders',values:[24,33,11,19,9]}]],
].map(([kind,label,title,labels,series])=>({label,config:{kind,title,labels,series}}))

export default function ChartGallery() {
  const [kind,setKind] = useState('grouped-bar')
  const [glow,setGlow] = useState(false)
  const finish = glow ? 'glow' : undefined
  const {config} = examples.find(example=>example.config.kind===kind)
  const linked = config.labels===months
  return <section aria-label="Chart gallery">
    <h2>Chart gallery</h2>
    <p>Explore a winery’s sample sales and club activity with <code>@caskstack/fjord-charts</code>.</p>
    <div className="report-actions">
      <label style={{minWidth:0}}>Chart type
        <select className="fj-input" aria-label="Chart type" value={kind} onChange={e=>setKind(e.target.value)}>
          {examples.map(({label,config})=><option key={config.kind} value={config.kind}>{label}</option>)}
        </select>
      </label>
      <label className="fj-choice"><input type="checkbox" checked={glow} onChange={e=>setGlow(e.target.checked)}/> Glow finish</label>
      {linked && <span>Inspect a month to compare orders and sales across both charts.</span>}
    </div>
    <div style={{display:'grid',gap:'1rem',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,25rem),1fr))'}}>
      <Chart key={kind} config={config} syncGroup={linked ? 'sales' : undefined} finish={finish} brush/>
      {linked && <Chart config={sales} syncGroup="sales" finish={finish}/>}
    </div>
  </section>
}

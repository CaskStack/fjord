import { useState } from 'react'
import {
  BarChart, Card, FjordProvider, GlassSelect, GlassSwitch, MetricCard, Table,
  type FjordMaterial,
} from '@caskstack/fjord-react'

type DashboardProps = {
  reports: Record<string, { channel: string, delivered: number, clicks: number }[]>
}

const count = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const materials: FjordMaterial[] = ['crystal', 'glass', 'frosted', 'elevated', 'solid']

export function Dashboard({reports}: DashboardProps) {
  const [period, setPeriod] = useState('7')
  const [material, setMaterial] = useState<FjordMaterial>('glass')
  const [dark, setDark] = useState(false)
  const [showRate, setRate] = useState(true)
  const [showChannels, setChannels] = useState(true)
  const rows = reports[period]
  const delivered = rows.reduce((total, row) => total + row.delivered, 0)
  const clicks = rows.reduce((total, row) => total + row.clicks, 0)

  return <FjordProvider background="aurora" material={material} theme={dark ? 'dark' : 'light'}>
    <main className="analytics">
      <Card className="draft-card">
        <small>Sample report</small>
        <h1>Campaign analytics</h1>
        <div className="report-settings">
          <div className="fj-field">
            <label htmlFor="period">Reporting period</label>
            <GlassSelect id="period" value={period} onChange={e => setPeriod(e.currentTarget.value)}>
              {Object.keys(reports).map(days => <option key={days} value={days}>Last {days} days</option>)}
            </GlassSelect>
          </div>
          <div className="fj-field">
            <label htmlFor="material">Material</label>
            <GlassSelect id="material" value={material} onChange={e => setMaterial(e.currentTarget.value as FjordMaterial)}>
              {materials.map(name => <option key={name} value={name}>{name[0].toUpperCase() + name.slice(1)}</option>)}
            </GlassSelect>
          </div>
        </div>
        <label className="actions">
          <GlassSwitch checked={dark} onChange={e => setDark(e.currentTarget.checked)}/>
          Dark mode
        </label>
        <label className="actions">
          <GlassSwitch checked={showRate} onChange={e => setRate(e.currentTarget.checked)}/>
          Show click rate
        </label>
        <label className="actions">
          <GlassSwitch checked={showChannels} onChange={e => setChannels(e.currentTarget.checked)}/>
          Show channel breakdown
        </label>
        <p role="status">Last {period} days · {count.format(delivered)} delivered · {count.format(clicks)} clicks</p>
        <a href="/pipeline">Open campaign planning</a>
      </Card>
      {(showRate || showChannels) && <div className="report-widgets">
        {showRate && <MetricCard label="Click rate" value={delivered ? percent.format(clicks / delivered) : 'No deliveries'}/>}
        {showChannels && <>
          <BarChart title="Clicks by channel" data={rows.map(row => ({label:row.channel, value:row.clicks}))}/>
          <Table caption="Channel breakdown">
            <thead><tr><th scope="col">Channel</th><th scope="col">Delivered</th><th scope="col">Clicks</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.channel}>
              <th scope="row">{row.channel}</th>
              <td>{count.format(row.delivered)}</td>
              <td>{count.format(row.clicks)}</td>
            </tr>)}</tbody>
          </Table>
        </>}
      </div>}
    </main>
  </FjordProvider>
}

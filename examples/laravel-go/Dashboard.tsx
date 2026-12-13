import { useState } from 'react'
import { Card, GlassSelect, GlassSwitch } from '@caskstack/fjord-react'

type DashboardProps = {
  reports: Record<string, { channel: string, delivered: number, clicks: number }[]>
}

const count = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

export function Dashboard({reports}: DashboardProps) {
  const [period, setPeriod] = useState('7')
  const [showRate, setRate] = useState(true)
  const [showChannels, setChannels] = useState(true)
  const rows = reports[period]
  const delivered = rows.reduce((total, row) => total + row.delivered, 0)
  const clicks = rows.reduce((total, row) => total + row.clicks, 0)

  return <main className="analytics">
    <Card className="draft-card">
      <small>Sample report</small>
      <h1>Campaign analytics</h1>
      <div className="fj-field">
        <label htmlFor="period">Reporting period</label>
        <GlassSelect id="period" value={period} onChange={e => setPeriod(e.currentTarget.value)}>
          {Object.keys(reports).map(days => <option key={days} value={days}>Last {days} days</option>)}
        </GlassSelect>
      </div>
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
    {(showRate || showChannels) && <Card className="draft-card">
      {showRate && <div>
        <h2>Click rate</h2>
        <strong>{delivered ? percent.format(clicks / delivered) : 'No deliveries'}</strong>
        <p>Clicks divided by delivered messages across both channels.</p>
      </div>}
      {showChannels && <table>
        <caption>Channel breakdown</caption>
        <thead><tr><th scope="col">Channel</th><th scope="col">Delivered</th><th scope="col">Clicks</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.channel}>
          <th scope="row">{row.channel}</th>
          <td>{count.format(row.delivered)}</td>
          <td>{count.format(row.clicks)}</td>
        </tr>)}</tbody>
      </table>}
    </Card>}
  </main>
}

import {AssistedReport} from './assistant/assistant.jsx'
import {useState} from 'react'
import ReportWorkspace from '../packages/cli/starters/report.tsx'
import {copyText} from './docs/agent-prompt.js'

export default function Blocks() {
  const [open,setOpen]=useState(false)
  const [message,setMessage]=useState('')
  return <div data-report-blocks="">
    <p>Explore sample reports, customize widgets and export records. Layouts stay on this device by account and report. The accounts share fictional data.</p>
    <details onToggle={e=>setOpen(e.currentTarget.open)} style={{marginBottom:20}}>
      <summary style={{cursor:'pointer'}}>Report header, activity feed and quick filter · source</summary>
      <p>The optional assistant is separate. Save as report.tsx and render &lt;ReportWorkspace /&gt;. Requires React 19, Fjord CSS and matching
        @caskstack/fjord-react, @caskstack/fjord-charts and @caskstack/fjord-workspace packages.</p>
      <button className="fj-button" type="button" onClick={async()=>setMessage(await copyText(BLOCK_SOURCE))}>Copy report.tsx</button>
      <span role="status">{message}</span>
      <pre tabIndex={0} style={{overflow:'auto',maxHeight:320,whiteSpace:'pre'}}>{open && BLOCK_SOURCE}</pre>
    </details>
    <ReportWorkspace Assistant={AssistedReport}/>
  </div>
}

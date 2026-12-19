import React from 'react'
import {createRoot} from 'react-dom/client'
import ReportWorkspace from './report.tsx'

createRoot(document.getElementById('app')).render(<main>
  <h1>Weekly activity</h1>
  <p>Sample data. Layouts are saved by account and report on this device.</p>
  <ReportWorkspace/>
</main>)

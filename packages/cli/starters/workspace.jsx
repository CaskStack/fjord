import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {WorkspaceShell, SmartForm} from '@caskstack/fjord-workspace'
import {Chart} from '@caskstack/fjord-charts'

const pages = [{label:'Overview',href:'#overview'},{label:'Settings',href:'#settings'}]
const steps = [{title:'Workspace settings',fields:[{name:'title',label:'Workspace name',required:true}]}]
const visits = {kind:'area',title:'Visits',labels:['Mon','Tue','Wed','Thu','Fri'],
  series:[{name:'Visitors',values:[81,94,87,112,130]}]}

function App() {
  const [current,setCurrent] = useState(location.hash || '#overview')
  const [title,setTitle] = useState('Tasting room')
  function navigate(href) {
    history.replaceState(null,'',href)
    setCurrent(href)
  }
  return <WorkspaceShell label={title} items={pages} current={current} onNavigate={navigate}>
    {current === '#settings'
      ? <SmartForm label="Settings" steps={steps} initialValues={{title}} submitLabel="Save locally"
          onSubmit={values=>{setTitle(values.title.trim());navigate('#overview')}}/>
      : <><h1>Weekly activity</h1><p>Sample data. Settings reset when you reload.</p><Chart config={visits}/></>}
  </WorkspaceShell>
}

createRoot(document.getElementById('app')).render(<App/>)

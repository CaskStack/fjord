import { useState } from 'react'
import { DataGrid, GridActions } from '@caskstack/fjord-workspace'

const columns = [
  {key:'name',label:'Release',width:210,frozen:true},
  {key:'region',label:'Region'},
  {key:'cases',label:'Cases',editable:true,aggregate:'sum'},
  {key:'price',label:'Price ($)',editable:true,aggregate:'mean'},
  {key:'tier',label:'Club tier'},
  {key:'channel',label:'Channel'},
  {key:'vintage',label:'Vintage'},
]
const names=['Chardonnay','Sauvignon Blanc','Pinot Noir','Grenache','Syrah','Cabernet']
const regions=['Sonoma','Napa','Willamette']
const channels=['Online','Tasting room','Wholesale']
const sample = Array.from({length:1200},(_,id)=>({
  id, name:names[id%names.length]+' #'+(id+1), region:regions[Math.floor(id/4)%3],
  cases:12+(id*41)%100, price:32+(id*13)%50, vintage:2025-id%5,
  tier:id%2?'Reserve':'Estate', channel:channels[id%3],
  parent:id%4 ? id-id%4 : null,
}))

export default function GridDemo() {
  const [rows,setRows]=useState(sample)
  return <section aria-label="Grid example">
    <h2>Wine inventory</h2>
    <p>Explore 1,200 sample lots. Edit Cases or Price, then group by Region to see total cases and average prices.
      Clear grouping to return to the lot hierarchy. Views stay in this browser. Edits reset on reload.</p>
    <DataGrid label="Wine inventory" rows={rows} columns={columns} parentKey="parent" storageKey="fjord.docs.wine.views"
      onEdit={(item,key,value)=>setRows(prev=>prev.map(row=>item.id===row.id ? {...row,[key]:value} : row))}
      actions={(data,columns)=><GridActions rows={data} columns={columns} title="Wine inventory"/>}/>
  </section>
}

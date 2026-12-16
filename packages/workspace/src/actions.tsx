import {useMemo,useState} from 'react'
import {Chart, type ChartKind} from '@caskstack/fjord-charts'
import type { GridRow, GridColumn } from './grid.js'
import {gridCSV,gridWorkbook} from './spreadsheet.js'

export interface GridActionsProps {
  rows: readonly GridRow[]
  columns: readonly GridColumn[]
  title: string
}

export function GridActions({rows,columns,title}: GridActionsProps) {
  const [open,setOpen]=useState(false)
  const [error,setError]=useState('')
  const [measure,setMeasure]=useState('')
  const [category,setCategory]=useState('')
  const [kind,setKind]=useState<ChartKind>('grouped-bar')
  const numeric=useMemo(()=>columns.filter(c=>rows.length && rows.every(r=>Number.isFinite(r[c.key]))),[columns,rows])
  const metric=numeric.find(c=>c.key===measure)??numeric.find(c=>c.key!=='id')??numeric[0]
  const axis=columns.find(c=>c.key===category)??columns.find(c=>!numeric.includes(c))??columns[0]
  function save(format:'csv'|'xlsx') {
    setError('')
    try {
      const blob=format==='csv'?new Blob(['\uFEFF',gridCSV(rows,columns)],{type:'text/csv;charset=utf-8'}):gridWorkbook(rows,columns)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=(title.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,90)||'data')+'.'+format
      document.body.append(link)
      try {link.click()} finally {link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
    } catch(e) {setError(e instanceof RangeError?e.message:'Download failed. Try a smaller selection.')}
  }
  const rowStyle={display:'flex',flexWrap:'wrap' as const,alignItems:'center',gap:8}
  const subset=rows.slice(0,100)
  return <div style={{width:'100%',minWidth:0}}>
    <div style={rowStyle}>
      <button className="fj-button" type="button" onClick={()=>save('csv')}>Export CSV</button>
      <button className="fj-button" type="button" onClick={()=>save('xlsx')}>Export Excel</button>
      <button className="fj-button" type="button" disabled={!metric} aria-expanded={open && !!metric}
        onClick={()=>setOpen(!open)}>{open?'Close chart':'Create chart'}</button>
      <small>{rows.length} rows in this selection</small>
    </div>
    {error && <p role="alert">{error}</p>}
    {open && metric && axis && <>
      <div style={rowStyle}>
        <label>Labels<select className="fj-input" value={axis.key} onChange={e=>setCategory(e.target.value)}>
          {columns.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        <label>Measure<select className="fj-input" value={metric.key} onChange={e=>setMeasure(e.target.value)}>
          {numeric.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        <label>Chart type<select className="fj-input" value={kind} onChange={e=>setKind(e.target.value as ChartKind)}>
          <option value="grouped-bar">Bars</option><option value="area">Area</option>
          <option value="sparkline">Sparkline</option><option value="heatmap">Heatmap</option></select></label>
      </div>
      {rows.length>100 && <p>Previewing the first 100 rows. Grid exports include all {rows.length} selected rows.</p>}
      <Chart config={{kind,title:title+' · '+metric.label,labels:subset.map(r=>String(r[axis.key]??r.id)),
        series:[{name:metric.label,values:subset.map(r=>Number(r[metric.key]))}]}}/>
    </>}
  </div>
}

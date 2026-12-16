// Compile in an isolated project against the packed release, without workspace aliases.
import { Chart } from "@caskstack/fjord-charts"
import { Button, FjordProvider, GlassButton, Scheduler, TextField, ThinkingOrb,
  type ScheduleEvent, type FjordMaterial } from '@caskstack/fjord-react'
import { mountFjord } from '@caskstack/fjord-dom'
import { mountGlass, observeLiquidGlass } from '@caskstack/fjord-glass'
import { mountOrb } from '@caskstack/fjord-orbs'

export function Campaign({events, save, material}: {
  events: ScheduleEvent[]
  save: (items: ScheduleEvent[]) => void
  material: FjordMaterial
}) {
  return <FjordProvider material={material} theme="dark">
    <TextField label="Subject" floatingLabel onChange={e=>e.currentTarget.value.trim()} />
    <Button variant="secondary" type="button">Cancel</Button>
    <GlassButton onClick={e=>e.currentTarget.focus()}>Save</GlassButton>
    <ThinkingOrb appearance="glacier" state="thinking" />
    <Chart material={material} config={{kind:"area", title:"Visits", labels:["Monday"], series:[{name:"Readers", values:[12]}]}} />
    <Scheduler events={events} defaultView="week" onEventsChange={save} />
  </FjordProvider>
}

export function mount(root: HTMLElement, canvas: HTMLCanvasElement, source: HTMLCanvasElement) {
  const dom = mountFjord(root)
  const glass = observeLiquidGlass(root)
  const lens = mountGlass(canvas,source,{motion:false,highlight:0})
  const orb = mountOrb(root,{appearance:'plasma'})
  dom.refresh()
  if (lens.active) lens.refresh()
  orb.update({state:'listening',amplitude:.5})
  return () => { orb.destroy(); lens.destroy(); glass.destroy(); dom.destroy() }
}

import {DataGrid, GridActions} from '@caskstack/fjord-workspace'
import {createTheme, themeCSS} from '@caskstack/fjord-workspace/theme'
import {FjordPlugin} from '@caskstack/fjord-vue'
export const plugin = FjordPlugin
export const theme = themeCSS(createTheme('dark'))
export const grid = <DataGrid label="Orders" columns={[{key:'count',label:'Count'}]} rows={[{id:1,count:4}]}
  actions={(rows, columns)=><GridActions rows={rows} columns={columns} title="Orders"/>}/>

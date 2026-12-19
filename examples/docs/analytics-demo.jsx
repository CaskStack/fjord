import { AnalyticsDashboard } from '@caskstack/fjord-workspace'

const labels = ['January','February','March','April','May','June']
const series = [
  {name:'Online',values:[82,70,103,86,118,96]},
  {name:'Tasting room',values:[58,76,65,112,107,139]},
]
const widgets = [
  {id:'orders',title:'Online orders',kind:'total',series:'Online'},
  {id:'average',title:'Monthly tasting room orders',kind:'average',series:'Tasting room'},
  {id:'trend',title:'Orders by channel',kind:'area'},
  {id:'mix',title:'Combined orders',kind:'stacked-bar'},
]

export default function AnalyticsDemo() {
  return <>
    <p>Explore six months of sample winery orders. Choose a range for all widgets, then inspect one month in both charts. This demo saves your widget layout on this device.</p>
    <p>Edit a widget to choose its series and display. Unavailable choices are explained in the editor. Radar requires three or more labels, nonnegative values and a positive maximum. Zoom affects only the plot. Chart tables and CSV keep the full filtered range.</p>
    <AnalyticsDashboard label="Winery orders" labels={labels} series={series}
      defaultWidgets={widgets} storageKey="fjord.demo.orders.v1"/>
  </>
}

import { useMemo, useState, useRef } from 'react'
import {
  KanbanBoard, TreeView, SplitPane, VirtualGrid, NotificationCenter,
  GlassRadioGroup, GlassSegmentedControl,
} from '@caskstack/fjord-react'

const columns = [{id:'draft',title:'Draft'}, {id:'review',title:'In review'}, {id:'ready',title:'Ready'}]
const initial = [
  {id:'1',title:'Spring release',columnId:'draft',description:'Introduce the new vintage.',tag:'Email',assignee:'Morgan'},
  {id:'2',title:'Pickup reminder',columnId:'draft',tag:'SMS',assignee:'Alex'},
  {id:'3',title:'Club newsletter',columnId:'review',tag:'Email',assignee:'Sam'},
  {id:'4',title:'Tasting invite',columnId:'ready',tag:'Email',assignee:'Jules'},
]
const regions = [
  {id:'all',label:'All regions',children:[
    {id:'west',label:'West',children:[{id:'CA',label:'California'},{id:'OR',label:'Oregon'}]},
    {id:'east',label:'East',children:[{id:'NY',label:'New York'},{id:'VA',label:'Virginia'}]},
  ]},
]
const fields = [
  {key:'id',label:'Member',width:120},
  {key:'state',label:'State',width:100},
  {key:'channel',label:'Channel',width:120},
  {key:'visits',label:'Visits',width:100},
]
const channels = [{value:'all',label:'Both'}, {value:'Email',label:'Email'}, {value:'SMS',label:'SMS'}]

function Members() {
  const [region, select] = useState('all')
  const [channel, filter] = useState('all')
  const rows = useMemo(() => Array.from({length:10000},(_,i) => ({
    id:i+10001, state:['CA','OR','NY','VA'][i%4],
    channel:i%3 ? 'Email' : 'SMS', visits:(i*13)%41,
  })),[])
  const filtered = useMemo(() => rows.filter(row => {
    const group = ['CA','OR'].includes(row.state) ? 'west' : 'east'
    return ['all',group,row.state].includes(region) && (channel === 'all' || channel === row.channel)
  }),[rows,channel,region])
  return <>
    <p>Choose a region and channel to filter 10,000 sample members. Select a column heading to sort.</p>
    <SplitPane label="Filters" defaultSize={32}
      primary={<div className="flow-filters">
        <TreeView label="Regions" items={regions} defaultExpanded={['all','west']} value={region} onChange={select}/>
        <GlassRadioGroup label="Channel" options={channels} value={channel} onChange={filter}/>
      </div>}
      secondary={<div className="flow-results">
        <strong role="status">{filtered.length.toLocaleString('en-US')} members</strong>
        <VirtualGrid label="Audience members" columns={fields} rows={filtered} height={370}/>
      </div>}/>
  </>
}

export default function Workflow() {
  const [tab, setTab] = useState('board')
  const [cards, setCards] = useState(initial)
  const sequence = useRef(0)
  const [items, setItems] = useState([{id:'start',title:'Club newsletter',detail:'Sam requested a review.'}])
  function move(next) {
    const changed = next.find(card => card.columnId !== cards.find(old => old.id === card.id)?.columnId)
    const notice = {id:String(++sequence.current),title:changed?.title ?? 'Board updated',
      detail:changed ? 'Moved to '+columns.find(c => c.id === changed.columnId).title+'.' : 'Card order changed.'}
    setItems(previous => [notice,...previous])
    setCards(next)
  }
  return <div className="flow-demo">
    <div className="flow-switch">
      <GlassSegmentedControl label="Workspace" value={tab} onChange={setTab}
        options={[{value:'board',label:'Board'},{value:'members',label:'Audience'}]}/>
    </div>
    <div hidden={tab !== 'board'}>
      <p>Select a title to highlight a campaign. Updates below the board track stage and priority changes.</p>
      <KanbanBoard selectable label="Campaign stages" columns={columns} cards={cards} onChange={move}/>
      <NotificationCenter label="Updates" items={items} onChange={setItems}/>
    </div>
    <div hidden={tab !== 'members'}><Members/></div>
  </div>
}

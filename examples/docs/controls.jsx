import {useState} from 'react'
import {
  Autocomplete, Card, Checkbox, FjordProvider, MultiSelect, Navbar, RangeSlider,
  RadioGroup, Select, Slider, SplitButton, Stepper, Switch, Tabs, TextField,
} from '@caskstack/fjord-react'

const finishes = ['Crystal','Glass','Frosted','Elevated','Solid']
const skies = ['Aurora','Fjord','Sunset','Midnight','Glacier','Arctic','Brand']
const options = names => names.map(label=>({label,value:label}))
const places = options(['Cedar terrace','Garden pavilion','Hilltop lodge','Lake house'])
const groups = options(['Members','Guests','Neighbors','Volunteers'])
const palettes = {
  Dusk:['#253a80','#dd76a4','#ffbf78','#502950','#282442'],
  Dawn:['#6480bc','#ffac83','#fff7c0','#a34b45','#5a3353'],
  Mist:['#3e7695','#88d0cd','#fafde9','#265768','#142c45'],
}
const sample = {
  title:'An evening by the lake', venue:'Cedar terrace', seats:2, hours:[17,20],
  audience:['Members'], rsvp:true, dinner:false, light:68, palette:'Dusk',
}
const time = hour => (hour % 12 || 12) + (hour < 12 ? ' am' : ' pm')

function Invitation({draft}) {
  const [sky,haze,sun,land,water] = palettes[draft.palette]
  return <section className="fc-ticket" aria-label="Invitation preview">
    <div className="fc-art" aria-hidden="true" style={{
      background:'linear-gradient('+sky+','+haze+' 48%,'+sun+' 61%,'+haze+' 72%,'+water+')',
    }}>
      <div className="fc-sun" style={{background:sun,bottom:26+draft.light*.52+'%'}}/>
      <svg viewBox="0 0 400 200" preserveAspectRatio="none">
        <path fill={land} opacity=".44" d="M0 120L57 69L86 83L141 52L201 95L260 74L294 86L387 22L400 22V120Z"/>
        <path fill={land} opacity=".77" d="M0 120V53L45 68L87 61L147 94L165 92L201 112L245 101L305 94L343 80L400 70V120Z"/>
        <path fill={water} d="M0 32Q32 78 67 81T160 117L0 124ZM400 55Q373 70 341 101L253 119L400 125Z"/>
        {Array.from({length:17},(_,i)=><path key={i} stroke={sun} opacity=".55"
          d={'M'+(239+(i*17%31))+' '+(124+i*4)+'h'+(10+i*19%35)}/>)}
        <path fill={water} d="M0 116Q40 151 131 158L193 170L153 177L268 200H0ZM400 155Q312 159 274 177L333 180L261 200H400Z"/>
      </svg>
    </div>
    <div className="fc-paper">
      <small>{draft.audience.join(' · ') || 'Open invitation'}</small>
      <h2>{draft.title.trim() || 'Untitled gathering'}</h2>
      <p>{draft.venue || 'Venue to follow'}<br/>{[...new Set(draft.hours)].map(time).join(" – ")}</p>
      <p>{draft.seats} {draft.seats===1?'seat':'seats'}{draft.dinner && ' · Dinner included'}</p>
      {draft.rsvp && <strong>RSVP requested</strong>}
    </div>
  </section>
}

export default function Controls() {
  const [motion, setMotion] = useState('liquid')
  const [finish, setFinish] = useState('glass')
  const [backdrop, setBackdrop] = useState('aurora')
  const [draft, setDraft] = useState(sample)
  const [saved, setSaved] = useState(sample)
  const [notice, setNotice] = useState('Try editing the invitation.')
  const edit = key => value => {
    setDraft(previous=>({...previous,[key]:value}))
    setNotice('Unsaved changes')
  }
  const pick = (label, list, value, update) =>
    <Select label={label} value={value} onChange={e=>update(e.target.value)}>
      {list.map(item=><option key={item} value={item.toLowerCase()}>{item}</option>)}
    </Select>
  return <section className="fc-gallery" aria-label="Invitation studio">
    <p className="hint">Switch between Event, Guests and Art to follow the lens. In Guests, press the seat buttons or drag either end of Event hours. Choose Solid to compare.</p>
    <FjordProvider material={finish} background={backdrop} brandColor="#059b83" data-fjord-motion={motion}>
      <div className="fc-picker">
        {pick('Material',finishes,finish,setFinish)}
        {pick('Background',skies,backdrop,setBackdrop)}
        {pick('Motion',['Liquid','Spring','Soft','Reduced','None'],motion,setMotion)}
      </div>
      <div className="fc-editor">
        <Card>
          <Tabs label="Edit invitation" items={[
            {label:'Event',content:<div className="fc-stack">
              <TextField label="Event title" floatingLabel value={draft.title} maxLength={65}
                onChange={e=>edit('title')(e.target.value)}/>
              <Autocomplete label="Venue" options={places} value={draft.venue} onChange={edit('venue')}/>
              <Switch label="Request an RSVP" checked={draft.rsvp} onChange={e=>edit('rsvp')(e.target.checked)}/>
              <Checkbox label="Include dinner" checked={draft.dinner} onChange={e=>edit('dinner')(e.target.checked)}/>
            </div>},
            {label:'Guests',content:<div className="fc-stack">
              <MultiSelect label="Guest lists" options={groups} value={draft.audience} onChange={edit('audience')}/>
              <Stepper label="Seats per invitation" min={1} max={8} value={draft.seats} onChange={edit('seats')}/>
              <RangeSlider label="Event hours" min={9} max={22} value={draft.hours} onChange={edit('hours')}/>
            </div>},
            {label:'Art',content:<div className="fc-stack">
              <RadioGroup label="Sky palette" name="sky" options={options(Object.keys(palettes))}
                value={draft.palette} onValueChange={edit('palette')}/>
              <Slider label="Sun height" min={0} max={100} value={draft.light} onChange={edit('light')}/>
            </div>},
          ]}/>
          <SplitButton label="Save draft" menuLabel="More" onClick={()=>{
            setSaved(draft)
            setNotice('Saved in this preview.')
          }} items={[
            {label:'Restore saved draft',onSelect:()=>{setDraft(saved); setNotice('Restored saved draft.')}},
            {label:'Reset to example',onSelect:()=>{setDraft(sample); setNotice('Example loaded.')}},
          ]}/>
          <div className="fc-notice" role="status">{notice}</div>
        </Card>
        <Invitation draft={draft}/>
      </div>
      <Navbar label="Control references">
        <a href="#SplitButton">Split button</a>
        <a href="#RangeSlider">Range slider</a>
        <a href="#Stepper">Stepper</a>
        <a href="#Slider">Slider</a>
        <a href="#Tabs">Tabs</a>
        <a href="#glass-designer">Glass designer</a>
      </Navbar>
    </FjordProvider>
    <p className="hint">Drafts stay in this tab until you reload. No invitations are sent.</p>
  </section>
}

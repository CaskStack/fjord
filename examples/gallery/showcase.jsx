import {useState,useRef,useEffect} from 'react'
import {GlassIconButton,GlassSlider,GlassSwitch,GlassSegmentedControl} from '@caskstack/fjord-react'

const paths={
  moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  save:'M6 3h12v18l-6-4-6 4z',
  arrow:'M5 19 19 5M6 5h13v13',
  back:'M20 12H4m7-7-7 7 7 7',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  play:'M7 4 20 12 7 20Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
  prev:'M18 5 8 12l10 7ZM5 5v14',next:'M6 5l10 7-10 7Zm13 0v14',
  audio:'M3 10v4m4-9v14m5-16v18m5-14v10m4-7v4',
  trend:'M3 17l6-6 4 4 8-10m-6 0h6v6',
  tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  glass:'M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM8 15q0 3 3 3',
  nav:'M3 10 21 3l-7 18-3-8Z',
  layers:'m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5',
  bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4ZM10 20q2 2 4 0',
  chart:'M4 20v-8m8 8V4m8 16V9',
  pane:'M3 4h18v16H3ZM3 9h18M9 9v11',
  vue:'M2 4h7l3 5 3-5h7L12 21ZM6 4l6 10 6-10',
  form:'M5 3h14v18H5ZM9 8h6M9 12h6M9 16h3',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  close:'M6 6l12 12M6 18 18 6',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  git:'M9 21v-3.5C5 19 5 16 3 16m12 5v-4q0-1-.8-1.7C21 14.6 22 9 19 6q.6-1.8-.1-3.4-2.1.1-4 1.5a13 13 0 0 0-5.8 0q-2-1.5-4-1.5Q4.4 4 5 6c-3 3-2 8.6 4.8 9.3Q9 16 9 17.5',
}
export function Icon({name,size=18,fill=false}){
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" fill={fill?'currentColor':'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

const tracks=[['Northern Lights',220,[0,7,12,16,19,14,12,7]],['Midnight Sun',196,[0,12,15,19,17,12,10,7]],['Still Water',174.61,[0,7,14,19,16,12,14,7]]]
// Short original loops synthesized locally, only after pressing Play.
function sound(context,track){
  const [,base,notes]=tracks[track]
  const rate=context.sampleRate,buffer=context.createBuffer(1,rate*24,rate)
  const samples=buffer.getChannelData(0)
  for(let n=0;n<24;n++){
    const f=base*2**(notes[n%8]/12)
    for(let i=0;i<rate*4;i++){
      const t=i/rate,phase=2*Math.PI*f*t
      samples[(n*rate+i)%samples.length]+=.105*Math.sin(Math.PI*t/4)**2*(Math.sin(phase)+.25*Math.sin(phase*2.002)+.42*Math.sin(phase/2))
    }
  }
  const source=context.createBufferSource()
  source.buffer=buffer
  source.loop=true
  source.connect(context.destination)
  return source
}

function Player(){
  const [track,choose]=useState(0),[playing,play]=useState(false),[time,seek]=useState(0)
  const [error,warn]=useState(false)
  const clock=useRef(null),source=useRef(null),start=useRef(0)
  useEffect(()=>{
    if(!playing)return
    const timer=setInterval(()=>seek((clock.current.currentTime-start.current)%24),200)
    return ()=>clearInterval(timer)
  },[playing])
  useEffect(()=>()=>{clock.current?.close()},[])
  function update(index,offset,active){
    source.current?.stop()
    source.current=null
    choose(index)
    seek(offset)
    play(active)
    if(!active)return
    try {
      const ctx=clock.current??=new AudioContext()
      ctx.resume().catch(()=>{play(false);warn(true)})
      const node=sound(ctx,index)
      start.current=ctx.currentTime-offset
      node.start(0,offset)
      source.current=node
    } catch {play(false);warn(true)}
  }
  return <div className="audio">
    <div className={'cover record'+track} aria-hidden="true"><span/></div>
    <div className="track">
      <div className="title"><strong aria-live="polite">{tracks[track][0]}</strong><Icon name="audio"/></div>
      <small>{error?'Audio unavailable':'Fjord Sessions'}</small>
      <div className="wave">{Array.from({length:54},(_,i)=><i key={i} style={{height:(15+83*Math.abs(Math.cos(i*.19+track)*Math.sin(i*7.4)))+'%',opacity:i/54<=time/24?1:.52}}/>)}
        <input type="range" aria-label="Track position" min="0" max="23.99" step=".1" value={time} onChange={e=>update(track,+e.target.value,playing)}/>
      </div>
      <div className="transport">
        <small>0:{String(Math.floor(time)).padStart(2,'0')}</small>
        <GlassIconButton aria-label="Previous track" onClick={()=>update((track+2)%3,0,playing)}><Icon name="prev" fill/></GlassIconButton>
        <GlassIconButton className="play" aria-label={playing?'Pause':'Play'} onClick={()=>update(track,time,!playing)}><Icon name={playing?'pause':'play'} fill/></GlassIconButton>
        <GlassIconButton aria-label="Next track" onClick={()=>update((track+1)%3,0,playing)}><Icon name="next" fill/></GlassIconButton>
        <small>0:24</small>
      </div>
    </div>
  </div>
}
function Insights(){
  const [period,set]=useState('week')
  return <div className="insight">
    <div className="title"><strong>Visitors</strong><GlassSegmentedControl label="Time range" value={period} onChange={set} options={[{value:'week',label:'7D'},{value:'month',label:'30D'}]}/></div>
    <b>{period==='week'?'12,048':'48,291'}</b> <span>{period==='week'?'+18%':'+24%'}</span>
    <svg viewBox="0 0 320 54" role="img" aria-label="Sample visits trending up">
      <defs><linearGradient id="tide" x2="0" y2="1"><stop stopColor="#6ef9de" stopOpacity=".55"/><stop offset="1" stopColor="#6ef9de" stopOpacity="0"/></linearGradient></defs>
      <path fill="url(#tide)" stroke="#78ffe0" strokeWidth="2" d={(period==='week'?'M0 44 Q20 20 40 30 T80 28 T120 21 T160 16 T200 23 T240 18 T280 10 L320 4':'M0 40 L32 36 64 44 96 20 128 33 160 28 192 6 224 21 256 15 288 17 320 3')+' V60H0Z'}/>
    </svg>
  </div>
}
export default function Showcase({quiet,setQuiet,blur,setBlur}){
  const [demo,select]=useState(0)
  return <aside className="showcase" data-fjord-mode="dark" aria-label="Live examples">
    <div className="instrument" style={{'--haze':blur+'px'}}>
      {demo===0?<Player/>:demo===1?<Insights/>:<div className="adjust">
        <div className="title"><strong>Glass settings</strong><Icon name="tune"/></div>
        <label>Blur <GlassSlider min="0" max="36" value={blur} onChange={e=>setBlur(+e.target.value)}/><span>{blur}px</span></label>
        <label>Reduce motion <GlassSwitch checked={quiet} onChange={e=>setQuiet(e.target.checked)}/></label>
      </div>}
    </div>
    <div className="scenes">{['Player','Insights','Settings'].map((label,i)=><button key={label} aria-pressed={demo===i} onClick={()=>select(i)}>{label}</button>)}</div>
  </aside>
}

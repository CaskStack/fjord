import Blocks from '../blocks.jsx'
import {createRoot} from 'react-dom/client'
import {useState,useEffect,useLayoutEffect,useRef} from 'react'
import {FjordProvider} from '@caskstack/fjord-react'
import {createApp} from 'vue'
import catalog from 'catalog'
import Showcase,{Icon} from './showcase.jsx'
import '../../packages/css/style.css'
import './gallery.css'
import {agentPrompt,copyText} from '../docs/agent-prompt.js'

const root=document.querySelector('#app')
const home=new URL(document.querySelector('link[rel=canonical]').href)
const site=new URL(home.pathname.endsWith('/components/')?'../':'./',home).href
const cloud=home.hostname==='fjordui.com'
const groups={All:'all','Liquid glass':'glass',Forms:'form',Navigation:'nav',Surfaces:'layers',Feedback:'bell','Data and scheduling':'chart','Application workspace':'pane',Materials:'tune',Vue:'vue'}
const labels={All:'All components','Data and scheduling':'Data & scheduling','Application workspace':'Workspace'}
const first=['GlassSwitch','ThinkingOrb','LineChart','PeriodSwitcher','GlassSegmentedControl','Calendar','GlassDock','MetricCard','RangeSlider','GlassButtonGroup','DataGrid','GlassDialog','DonutChart','Vue.FjordTabs','GlassSlider','KanbanBoard','GlassDropdown','Avatar','SmartForm']
const rank=item=>first.includes(item.name)?first.indexOf(item.name):100
const items=[...catalog].sort((a,b)=>rank(a)-rank(b))
const all=new Map(items.map(item=>[item.name,item]))
const section=name=>'#/'+name
const selected=()=>all.get(location.hash.slice(2))
const display=item=>item.name.replace('Vue.','')
const docs=item=>site+'docs/#'+(item.group==='Vue'?'vue':item.name)
function stored(key,def){
  try {return JSON.parse(localStorage.getItem('fjord-gallery-'+key))??def} catch {return def}
}
function remember(key,value){
  try {localStorage.setItem('fjord-gallery-'+key,JSON.stringify(value))}catch{}
}
function Header({mode,change}){
  return <header className="topbar"><div className="wrap">
    <a href={site} className="wordmark"><svg aria-hidden="true" viewBox="0 0 40 32" width="34"><path fill="currentColor" d="M0 26 15 2l5 8-10 16zm14 0L27 5l5 8-8 13zm14 0 6-10 6 10z"/></svg> Fjord UI</a>
    <nav aria-label="Explore">
      <a href="#gallery">Components</a><a href="#blocks">Blocks</a><a href={site+(cloud?'studio/':'')}>Studio</a><a href={site+(cloud?'studio/':'')+'#motion'}>Motion</a><a href={site+'docs/'}>Docs</a>
      <a href={cloud?site+'mcp':'https://github.com/CaskStack/fjord/blob/main/packages/mcp/README.md'}>MCP</a>
    </nav>
    <div className="tools">
      <a aria-label="GitHub" href="https://github.com/CaskStack/fjord"><Icon name="git" size={22}/></a>
      <button aria-label={'Switch to '+(mode==='dark'?'light':'dark')+' mode'} onClick={change}><Icon name={mode==='dark'?'sun':'moon'} size={21}/></button>
    </div>
  </div></header>
}

function VueExample({demo}){
  const el=useRef(null)
  useLayoutEffect(()=>{
    const app=createApp(demo)
    app.mount(el.current)
    return ()=>app.unmount()
  },[demo])
  return <div ref={el}/>
}

const sizes={AnalyticsDashboard:750,WorkspaceShell:680,DashboardBuilder:550,AppShell:550,DataGrid:650,DataTable:520,VirtualGrid:430,Calendar:460,Scheduler:620,KanbanBoard:530,AssistantChat:430,AgentRun:640,ToolApproval:330,AgentSteps:300,SmartForm:450,Chart:540,PeriodSwitcher:640,BarChart:395,TrendChart:410,LineChart:385,DonutChart:400,RichTextEditor:440,ActivityPanel:420,SplitPane:430,PageHeader:480}
function Example({item,mini=false}){
  const {Demo,name}=item
  const wrap=useRef(null)
  const [active,show]=useState(!mini)
  useEffect(()=>{
    if(!mini)return
    const observer=new IntersectionObserver(([entry])=>show(entry.isIntersecting),{rootMargin:'380px'})
    observer.observe(wrap.current)
    return ()=>observer.disconnect()
  },[mini])
  useLayoutEffect(()=>{
    if(!mini||!active)return
    const frame=wrap.current,inner=frame.firstElementChild
    const measure=()=>{
      const scale=Math.min(1,(frame.clientWidth-28)/Math.max(inner.scrollWidth,inner.offsetWidth),(frame.clientHeight-22)/Math.max(inner.scrollHeight,inner.offsetHeight))
      inner.style.transform='scale('+scale+')'
    }
    measure()
    const o=new ResizeObserver(measure)
    o.observe(frame)
    o.observe(inner)
    return ()=>o.disconnect()
  },[active,mini])
  return <div ref={wrap} className={'demo '+(mini?'mini':'full')} data-demo={name} inert={mini}>
    {active&&<div className="sample" style={{'--size':sizes[name]?sizes[name]+'px':undefined}}>
      {item.group==='Vue'?<VueExample demo={Demo}/>:<Demo/>}
    </div>}
  </div>
}
function Save({item,saved,toggle}){
  return <button className="keep" aria-label={'Save '+item.name} title={saved?'Remove from saved':'Save component'} aria-pressed={saved} onClick={()=>toggle(item.name)}><Icon name="save" fill={saved}/></button>
}

function Gallery({saved,toggle,showcase}){
  const [group,pick]=useState('All'),[query,type]=useState(''),[only,filter]=useState(false),[list,layout]=useState(false)
  const search=useRef(null)
  useEffect(()=>{
    function shortcut(e){
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!selected()&&location.hash!=='#blocks'&&e.target!==search.current){
        e.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const matches=items.filter(item=>(!only||saved.includes(item.name))&&query.toLowerCase().trim().split(/\s+/).every(word=>
    [item.name,item.group,item.description,item.package||'React'].join(' ').toLowerCase().includes(word)))
  const results=matches.filter(item=>group==='All'||item.group===group)
  function reset(){pick('All');type('');filter(false)}
  return <>
    <div role="region" aria-label="Fjord UI showcase" className="hero" data-fjord-mode="dark"><div className="wrap">
      <div className="intro">
        <div className="eyebrow"><span/>Fjord UI &nbsp; v{root.dataset.version}</div>
        <h1>Component gallery</h1>
        <p>Explore {items.length} components. Try them live, fine-tune the details and copy the code for your next project.</p>
        <div className="links"><a href="#gallery">Browse components <span>↓</span></a><a href={site+'docs/#glass-designer'}>Glass designer <Icon name="arrow" size={15}/></a></div>
      </div>
      {showcase}
    </div></div>
    <main id="gallery" className="wrap library">
      <aside className="filters" aria-label="Categories"><h2>Categories</h2>
        {Object.entries(groups).map(([key,icon])=><button key={key} aria-pressed={group===key} onClick={()=>pick(key)}>
          <Icon name={icon} size={17}/>{labels[key]||key}<span>{key==='All'?matches.length:matches.filter(i=>i.group===key).length}</span></button>)}
      </aside>
      <div className="results">
        <div className="bar">
          <label className="find"><Icon name="search" size={20}/><input ref={search} type="search" aria-label="Search components" placeholder="Search components…" value={query} onChange={e=>type(e.target.value)}/><kbd>/</kbd></label>
          <select aria-label="Category" value={group} onChange={e=>pick(e.target.value)}>{Object.keys(groups).map(key=><option key={key} value={key}>{labels[key]||key}</option>)}</select>
          <button className="saved" aria-pressed={only} onClick={()=>filter(!only)}><Icon name="save" fill={only}/>Saved {saved.length||''}</button>
          <div className="views">{['Grid','List'].map((view,i)=><button key={view} aria-label={view+' view'} aria-pressed={list===!!i} onClick={()=>layout(!!i)}><Icon name={i?'list':'all'}/></button>)}</div>
        </div>
        <div className="sr" role="status">{results.length} results</div>
        <div className={'cards'+(list?' rows':'')}>
          {results.map(item=><article className="tile" key={item.name} data-style={items.indexOf(item)%8}>
            <Example item={item} mini/>
            <div className="caption">
              <div><a aria-label={'Explore '+item.name} href={section(item.name)}>{display(item)}</a>
                <small>{labels[item.group]||item.group}</small></div>
              {list&&<p>{item.description}</p>}
              <Save item={item} saved={saved.includes(item.name)} toggle={toggle}/>
            </div>
          </article>)}
        </div>
        {!results.length&&<div className="blank"><h2>{only&&!saved.length?'No saved components yet':'No matching components'}</h2><p>{only&&!saved.length?'Use the bookmark on a component to keep it here.':'Try a different category or search term.'}</p><button onClick={reset}>Show all components</button></div>}
      </div>
    </main>
  </>
}
function Snippet({label,text}){
  const [status,set]=useState('Copy')
  const ref=useRef(null)
  async function copy(){
    try {await navigator.clipboard.writeText(text);set('Copied')}
    catch {window.getSelection().selectAllChildren(ref.current);set('Selected')}
  }
  return <div className="snippet"><div className="title"><b>{label}</b><button onClick={copy} aria-live="polite"><Icon name="copy" size={15}/>{status}</button></div><pre tabIndex="0"><code ref={ref}>{text}</code></pre></div>
}

function PromptCopy({item}){
  const [status,set]=useState('')
  return <div className="prompt"><button onClick={async()=>{set('');set(await copyText(agentPrompt({...item,code:item.reference},site)))}}><Icon name="copy" size={15}/>Copy prompt for AI agent</button><span role="status" aria-live="polite">{status}</span></div>
}

function Detail({item,saved,toggle,back,mode}){
  const [finish,change]=useState('glass'),[key,restart]=useState(0),[theme,setTheme]=useState(mode)
  const vue=item.group==='Vue', workspace=item.group==='Application workspace'
  const packages=vue?['css','dom','vue']:workspace?['css','react','charts','workspace']:item.package==='@caskstack/fjord-charts'?['css','charts']:['css','react']
  const code=item.code.replace(vue?/(<template>\n)([\s\S]*)(\n<\/template>)/:/(return <>\n)([\s\S]*)(\n  <\/>)/,
    (_,start,body,end)=>{
      const pad=vue?'  ':'    '
      return start+pad+'<div data-fjord-mode="'+theme+'" data-fjord-material="'+finish+'">\n'+
        body.replace(/^/gm,'  ')+'\n'+pad+'</div>'+end
    })
  const install='npm install '+(vue?'vue@^3.5 ':'react@19 react-dom@19 ')+packages.map(p=>site+'npm/'+p+'.tgz').join(' ')
  const tools={ThinkingOrb:'orb-designer',Calendar:'schedule',Scheduler:'schedule',Chart:'dashboard',PeriodSwitcher:'dashboard',DataGrid:'DataGrid',SmartForm:'SmartForm'}
  const tool=tools[item.name]||(item.group==='Liquid glass'?'glass-designer':null)
  const more=items.filter(i=>i.group===item.group&&i!==item).slice(0,4)
  return <main className="wrap detail">
    <button className="back" onClick={back}><Icon name="back"/>All components</button>
    <div className="title"><h1 tabIndex={-1}>{display(item)}</h1><Save item={item} saved={saved.includes(item.name)} toggle={toggle}/></div>
    <p>{item.description}</p>
    <div className="bench">
      <div className="title"><b>Live preview</b>
        <select aria-label="Material" value={finish} onChange={e=>change(e.target.value)}>{['glass','frosted','crystal','elevated','solid'].map(m=><option key={m} value={m}>{m[0].toUpperCase()+m.slice(1)}</option>)}</select>
        <button aria-label="Toggle preview theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}><Icon name={theme==='dark'?'sun':'moon'}/></button>
        <button aria-label="Reset preview" onClick={()=>{restart(key+1);setTheme(mode);change('glass')}}><Icon name="reset"/></button>
      </div>
      <FjordProvider className="live" theme={theme} material={finish}><Example key={key} item={item}/></FjordProvider>
    </div>
    <div className="how"><div><h2>Usage</h2><p>{item.props}</p><a href={docs(item)}>Open reference <Icon name="arrow" size={15}/></a>
      {tool&&<a href={site+'docs/#'+tool}>{tool.endsWith('designer')?'Customize in the designer':'See a full example'} <Icon name="arrow" size={15}/></a>}
      <PromptCopy key={item.name} item={item}/>
      {more.length>0&&<><h2>Related components</h2>{more.map(i=><a className="related" href={section(i.name)} key={i.name}>{display(i)}</a>)}</>}
      </div><div>
        <Snippet label="Install" text={install}/>
        <Snippet label={vue?'Vue · Example.vue':'React · Example.jsx'} text={code}/>
      </div></div>
  </main>
}
function App(){
  const [blocks,setBlocks]=useState(location.hash==='#blocks')
  const [current,navigate]=useState(selected)
  const [mode,setMode]=useState(()=>stored('mode','dark'))
  const [saved,save]=useState(()=>{const values=stored('saved',[]);return Array.isArray(values)?values.filter(x=>all.has(x)):[]})
  const [quiet,setQuiet]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [blur,setBlur]=useState(18)
  const last=useRef(null)
  const goingBack=useRef(false)
  useLayoutEffect(()=>{
    document.documentElement.dataset.fjordMode=mode
    remember('mode',mode)
  },[mode])
  useEffect(()=>{
    const update=()=>{navigate(selected());setBlocks(location.hash==='#blocks')}
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  useLayoutEffect(()=>{
    document.title=(current?display(current):'Component gallery')+' · Fjord UI'
    if(blocks){
      window.scrollTo(0,0)
      document.querySelector('#blocks h1')?.focus({preventScroll:true})
    }else if(current){
      window.scrollTo(0,0)
      document.querySelector('.detail h1')?.focus({preventScroll:true})
    }else if(last.current){
      const link=document.querySelector('.caption a[href="'+section(last.current)+'"]')
      link?.focus({preventScroll:true})
      link?.scrollIntoView({block:'center'})
      last.current=null
    }else if(location.hash==='#gallery') document.getElementById('gallery')?.scrollIntoView()
  },[current,blocks])
  function toggle(name){
    const next=saved.includes(name)?saved.filter(n=>n!==name):[...saved,name]
    remember('saved',next)
    save(next)
  }
  function back(){
    if(goingBack.current) window.history.back()
    else location.hash='gallery'
  }
  return <div data-fjord-motion={quiet?'reduced':'liquid'} onClick={e=>{
    const link=e.target.closest('.caption a,.related')
    if(!link)return
    if(!current) last.current=link.hash.slice(2)
    goingBack.current=!current
  }}>
    <Header mode={mode} change={()=>setMode(mode==='dark'?'light':'dark')}/>
    {blocks&&<main className="wrap" id="blocks"><h1 tabIndex={-1}>Report blocks</h1><Blocks/></main>}
    <div hidden={!!current||blocks}><Gallery saved={saved} toggle={toggle} showcase={!current&&!blocks&&<Showcase {...{quiet,setQuiet,blur,setBlur}}/>}/></div>
    {current&&<Detail key={current.name} {...{item:current,saved,toggle,back,mode}}/>}
  </div>
}
createRoot(root).render(<App/>)

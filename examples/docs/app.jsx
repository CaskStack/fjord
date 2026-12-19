import {vueControls} from './vue-reference.js'
import ThemeBuilder from './theme-builder.jsx'
import LayoutDemo from './layout-demo.jsx'
import GridDemo from './grid-demo.jsx'
import AnalyticsDemo from './analytics-demo.jsx'
import FormsDemo from './forms-demo.jsx'
import OrbDesigner from './orb-designer.jsx'
import Workspace, {workspaces} from './workspace.jsx'
import Schedule from './schedule.jsx'
import Dashboard from './dashboard.jsx'
import Workflow from './workflow.jsx'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import Playground from './playground.jsx'
import Composer from './composer.jsx'
import Planner from './planner.jsx'
import { Toolbar, Drawer, Popover, CommandPalette, GlassDialog, GlassDock, GlassDropdown, GlassToast, GlassButton, GlassInput } from '@caskstack/fjord-react'
import Controls from './controls.jsx'
import MaterialPreview from './material-preview.jsx'
import GlassDesigner from './glass-designer.jsx'
import ThemeDesigner from './theme.jsx'
import { components, additions } from './reference.js'
import { agentPrompt, copyText } from './agent-prompt.js'

const groups = [...new Set(components.map(item => item.group))]
const studio = 'https://caskstack.github.io/fjord/'
const repo = 'https://github.com/CaskStack/fjord'
const destinations = additions.map(item => ({label:item.name.slice(5),href:'#'+item.name}))
const route = () => location.hash.slice(1) || 'start'

function Code({text}) {
  const [status, setStatus] = useState('Copy')
  const ref = useRef(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied')
    } catch {
      window.getSelection().selectAllChildren(ref.current)
      setStatus('Selected')
    }
  }
  return <div className="code-block">
    <button onClick={copy} aria-live="polite">{status}</button>
    <pre tabIndex={0}><code ref={ref}>{text}</code></pre>
  </div>
}

function CopyPrompt({item}) {
  const [status, setStatus] = useState('')
  async function copy() {
    // Clear first so a repeat copy changes the live region and is announced again.
    setStatus('')
    setStatus(await copyText(agentPrompt(item)))
  }
  return <p className="copy-prompt">
    <button type="button" onClick={copy}>Copy prompt for AI agent</button>
    <span role="status" aria-live="polite">{status}</span>
  </p>
}

function Water({page}) {
  const [title, setTitle] = useState('Winter release')
  const [open, show] = useState(false)
  const [message, notify] = useState('')
  function submit(event) {
    event.preventDefault()
    const next = new FormData(event.currentTarget).get('title').trim()
    if (!next) return
    setTitle(next)
    show(false)
    notify('Draft renamed to ' + next)
  }
  return <div className="water" data-fjord-material="glass" data-fjord-mode="dark">
    <svg aria-hidden="true" viewBox="0 0 800 320" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#14294f"/><stop offset=".45" stopColor="#4778a3"/>
          <stop offset=".61" stopColor="#f6ae97"/><stop offset="1" stopColor="#104472"/>
        </linearGradient>
        <linearGradient id="sea" x2="0" y2="1">
          <stop stopColor="#73bed2"/><stop offset="1" stopColor="#0b435d"/>
        </linearGradient>
      </defs>
      <rect width="800" height="320" fill="url(#sky)"/>
      <circle cx="510" cy="142" r="41" fill="#ffebcc"/>
      <path fill="#55769a" d="M0 191L225 101 303 134 368 96 467 168 549 155 663 85 800 156V240H0Z"/>
      <path fill="#b4d9ec" d="M322 123L368 96 413 129 374 112 367 117 358 111Z"/>
      <path fill="#2c567c" d="M0 54L139 115 206 93 264 129 316 132 436 190 561 176 616 136 694 97 800 65V212H0Z"/>
      <path fill="url(#sea)" d="M0 193H800V320H0Z"/>
      {Array.from({length:44},(_,i) => <path key={i} stroke="#e3fbff" opacity=".33" d={`M${(i*283)%800} ${195+(i*13)%119}h${10+i%9*9}`} />)}
      <path fill="#0b3957" d="M0 58L84 94 141 148 221 162 344 209 0 227ZM800 44L714 88 652 163 542 201 800 213Z"/>
      <path fill="#082b40" d="M0 121L121 188 168 223 262 246 0 297ZM800 123L723 176 690 209 550 243 800 293Z"/>
    </svg>
    <div className="water-top">
      <div><span>Campaign draft</span><strong>{title}</strong></div>
      <GlassDropdown contextMenu label="Actions" items={[
        {label:'Rename draft',onSelect:() => show(true)},
        {label:'Show notification',onSelect:() => notify('Preview ready')},
      ]}/>
    </div>
    <GlassDialog open={open} title="Rename draft" onClose={() => show(false)}>
      <form key={String(open)} className="rename" onSubmit={submit}>
        <label>Draft name<GlassInput name="title" defaultValue={title} required pattern=".*\S.*" maxLength={36}/></label>
        <GlassButton type="submit">Save changes</GlassButton>
      </form>
    </GlassDialog>
    {message && <GlassToast key={message} tone="success" message={message} onDismiss={() => notify('')} />}
    <GlassDock label="Glass examples" items={destinations} current={'#'+page}/>
  </div>
}

function Intro() {
  return <>
    <p>Use <strong>Jump to</strong> or press Ctrl+K or Command+K to navigate. Visit the <a href="https://caskstack.github.io/fjord/lab/">standalone controls lab</a> or try the <a href="#playground">component playground</a>, <a href="#dashboard">dashboard</a>, <a href="#schedule">calendar</a>, <a href="#workflow">workflow</a>, <a href="#composer">composer</a> or <a href="#planner">campaign planner</a>.</p>
    <p><a href="#controls">Explore the glass control gallery</a>, <a href="#FjordProvider">try a material on a whole form</a> or <a href="#glass-designer">customize glass and export CSS</a>.</p>
    <h2>Build an application</h2>
    <p>Try the <a href="#WorkspaceShell">application shell</a>, edit a <a href="#DataGrid">data grid</a>, assemble an <a href="#AnalyticsDashboard">analytics dashboard</a> or validate a <a href="#SmartForm">multi-step form</a>. Explore <a href="#vue">Vue and Nuxt</a> and share a theme with the <a href="#tokens">token builder</a>.</p>
    <h2>Install Fjord</h2>
    <p>React 19 · Save the archives and <a href={studio+"npm/release.json"}>release manifest</a> together.</p>
    <Code text={'npm install '+studio+'npm/css.tgz '+studio+'npm/react.tgz'}/>
    <p>Import the stylesheet once.</p>
    <Code text={"import '@caskstack/fjord-css'\nimport { GlassButton } from '@caskstack/fjord-react'\n\nexport function Submit() {\n  return <GlassButton type=\"submit\">Save draft</GlassButton>\n}"}/>
    <p><a href={repo+"/blob/main/MIGRATION.md"}>Upgrade guide</a> · <a href={studio+"docs/2.5.0/"}>Manual</a> · <a href={studio+"npm/metrics.json"}>Build metrics</a></p>
    <h2>Connect an AI assistant</h2>
    <p>Use the read-only <a href={repo+'/blob/main/packages/mcp/README.md'}>Fjord MCP server</a> to search components, inspect props and generate examples. See the <a href={studio+'llms.txt'}>AI index</a> or <a href={studio+'registry.json'}>JSON registry</a>.</p>
    <Code text={'npx --yes --package='+studio+'npm/mcp.tgz fjord-mcp'}/>
    <h2>Other integrations</h2>
    <p>For plain HTML or Go templates, load the stylesheet and add <code>fj-liquid</code> to native controls. Use observeHighlights for pressure and observeLiquidGlass for refraction.</p>
    <Code text={'npm install '+studio+'npm/glass.tgz'}/>
    <Code text={"import { observeLiquidGlass, observeHighlights } from '@caskstack/fjord-glass'\nconst glass = observeLiquidGlass(document.body)\nconst pressure = observeHighlights(document.body)\n// On teardown\npressure.destroy()\nglass.destroy()"}/>
    <p><a href={repo+'/tree/main/integrations/laravel'}>Blade and Livewire</a> · <a href={repo+'/tree/main/examples/laravel-go'}>Laravel Go with Inertia</a> · <a href={studio+'npm/SHA256SUMS'}>Package checksums</a></p>
  </>
}

function ToolbarDemo() {
  const [size, setSize] = useState(18)
  return <>
    <Toolbar material="glass" label="Text size">
      <GlassButton disabled={size<=14} onClick={()=>setSize(size-2)}>Smaller</GlassButton>
      <GlassButton disabled={size>=28} onClick={()=>setSize(size+2)}>Larger</GlassButton>
    </Toolbar>
    <p aria-live="polite" style={{fontSize:size}}>Winter release · {size} px</p>
  </>
}

function App() {
  const [page, navigate] = useState(route)
  const [visitedControls, visitControls] = useState(page === 'controls')
  const [visitedOrb, visitOrb] = useState(page === 'orb-designer')
  const [visitedGlass, visitGlass] = useState(page === 'glass-designer')
  const [appearance, setAppearance] = useState({material:'glass',background:'aurora'})
  const [visitedSchedule, visitSchedule] = useState(page === 'schedule')
  const [visitedWorkflow, visitWorkflow] = useState(page === 'workflow')
  const [query, search] = useState('')
  const [expanded, expand] = useState(false)
  const [dark, setDark] = useState(false)
  const main = useRef(null)
  const field = useRef(null)
  const item = components.find(x => x.name === page)
  const tools = {
    tokens:{name:'Token builder',group:'Design',description:'Edit a scoped theme, check contrast and transfer tokens between apps.'},
    vue:{name:'Vue and Nuxt',group:'Getting started',description:'Use Vue 3 components with native form bindings, server rendering and Nuxt registration.'},
    controls: {name:'Control gallery', group:'Design', description:'Edit an invitation with glass controls. Change the finish and backdrop without losing your draft.'},
    'orb-designer': {name:'Orb designer',group:'Design',description:'Choose an appearance, size and state for your assistant. Copy the configuration into your app.'},
    'glass-designer': {name:'Glass designer', group:'Design', description:'Try individual controls against different backgrounds, adjust the glass and take the CSS into your app.'},
    playground: {name:'Component playground', group:'Design', description:'Try presets, adjust properties and copy JSX for your app.'},
    schedule: {name:'Campaign calendar',group:'Examples',description:'Move a campaign to a new date or open an event to change its time. Edits stay in this preview.'},
    dashboard: {name:'Campaign dashboard',group:'Examples',description:'Compare email and SMS results, customize your widgets and ask about the sample report.'},
    workflow: {name:'Campaign workflow', group:'Examples', description:'Move campaigns through review or explore audience segments. This demo uses local sample data and resets on reload.'},
    composer: {name:'Campaign composer', group:'Examples', description:'Write an invitation, choose audience groups and preview the draft. Files stay on this device and no messages are sent.'},
    planner: {name:'Campaign planner', group:'Examples', description:'Filter campaigns and reschedule a selection in local time. Changes stay in this preview until you reload.'},
  }
  const selected = item || tools[page] || (page === 'theme' ? {name:'Theme designer',group:'Design',description:'Adjust tokens, check contrast and export your theme.'} :
    {name:'Fjord UI',group:'Getting started',description:'Build with React, Vue, Nuxt, Blade or native HTML. Browse '+components.length+' React components and design a theme for your app.'})
  const matches = components.filter(x => (x.name+' '+x.group+' '+x.description).toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(() => {
    function change() {
      if (route() === 'orb-designer') visitOrb(true)
      if (route() === 'controls') visitControls(true)
      if (route() === 'glass-designer') visitGlass(true)
      if (route() === 'schedule') visitSchedule(true)
      if (route() === 'workflow') visitWorkflow(true)
      navigate(route()); expand(false)
      window.scrollTo(0,0)
      main.current.focus({preventScroll:true})
    }
    window.addEventListener('hashchange',change)
    return () => window.removeEventListener('hashchange',change)
  },[])
  useEffect(() => {document.title = selected.name + ' · Fjord docs'},[selected.name])
  useEffect(() => {document.documentElement.dataset.fjordMode = dark ? 'dark' : 'light'},[dark])
  function link(id,label) {
    return <a key={id} href={'#'+id} aria-current={page===id ? 'page' : undefined}
      onClick={() => {expand(false); if (id === page) main.current.focus()}}>{label}</a>
  }
  function go(id) {
    expand(false)
    search('')
    if (id === page) main.current.focus()
    else location.hash = id
  }
  const commands = [
    {id:'tokens',label:'Token builder',keywords:['design','theme','css','json']},
    {id:'vue',label:'Vue and Nuxt',keywords:['vue','nuxt','ssr']},
    {id:'start', label:'Getting started', keywords:['home','install']},
    {id:'playground', label:'Component playground', keywords:['preview','jsx','props']},
    {id:'schedule',label:'Campaign calendar',keywords:['scheduler','agenda','dates','events']},
    {id:'dashboard',label:'Campaign dashboard',keywords:['analytics','chat','assistant','widgets','report']},
    {id:'workflow',label:'Campaign workflow',keywords:['kanban','board','audience','grid','tree','notifications','panels']},
    {id:'composer', label:'Campaign composer', keywords:['editor','attachments','write','message']},
    {id:'planner', label:'Campaign planner', keywords:['schedule','reschedule','bulk']},
    {id:'controls',label:'Control gallery',keywords:['invitation','forms','glass','slider','stepper','controls','navigation']},
    {id:'orb-designer',label:'Orb designer',keywords:['voice','thinking','appearance']},
    {id:'glass-designer',label:'Glass designer',keywords:['liquid','refraction','frosted','clear','blur','material','css']},
    {id:'theme', label:'Theme designer', keywords:['colors','css','contrast']},
    ...components.map(({name,group}) => ({id:name,label:name,keywords:[group]})),
  ].map(item => ({...item,onSelect:()=>go(item.id)}))
  commands.push({id:'mode',label:dark ? 'Use light mode' : 'Use dark mode',onSelect:()=>setDark(!dark)})
  const demo = !item && !tools[page] && page !== 'theme' || additions.some(x => x.name === page)
  return <>
    <a className="docs-skip" href="#content" onClick={e=>{e.preventDefault();main.current.focus()}}>Skip to content</a>
    <header className="docs-bar fj-pane" data-fjord-material="frosted">
      <a href="#start" className="brand"><svg viewBox="0 0 40 32" width="32" height="28" aria-hidden="true"><path fill="currentColor" d="M0 26 15 2l5 8-10 16zm14 0L27 5l5 8-8 13zm14 0 6-10 6 10z"/></svg>Fjord <span>Docs</span></a>
      <button className="docs-toggle" aria-expanded={expanded} aria-controls="index" onClick={()=>{expand(!expanded);if(!expanded)requestAnimationFrame(()=>field.current?.focus())}}>Browse</button>
      <CommandPalette items={commands} rankMatches shortcut trigger="Jump to" title="Navigate Fjord" placeholder="Search pages and components"/>
      <a href={studio+'components/'}>Gallery</a>
      <a href={studio+'#studio'}>Studio</a>
      <button onClick={()=>setDark(!dark)}>{dark ? 'Light' : 'Dark'}</button>
    </header>
    <div className="docs-layout">
      <nav id="index" className="fj-pane" data-fjord-material="glass" aria-label="Documentation" data-expanded={expanded} onKeyDown={event=>{if(event.key==='Escape'){expand(false);document.querySelector('.docs-toggle').focus()}}}>
        <input className="fj-input" type="search" ref={field} aria-label="Find a component" placeholder="Find a component…" value={query} onChange={e=>search(e.target.value)}/>
        {link('start','Getting started')}{link('vue','Vue and Nuxt')}{link('tokens','Token builder')}{link('controls','Control gallery')}{link('playground','Playground')}{link('dashboard','Campaign dashboard')}{link('schedule','Campaign calendar')}{link('workflow','Campaign workflow')}{link('composer','Campaign composer')}{link('planner','Campaign planner')}{link('theme','Theme designer')}{link('glass-designer','Glass designer')}{link('orb-designer','Orb designer')}<a href="https://caskstack.github.io/fjord/lab/">Controls lab ↗</a>
        {!matches.length && <p>No components found.</p>}
        {groups.map(group => {
          const results = matches.filter(x => x.group === group)
          return results.length > 0 && <section key={group}><h2>{group}</h2>{results.map(x=>link(x.name,x.name))}</section>
        })}
      </nav>
      <main id="content" ref={main} tabIndex={-1}>
        <div className="crumb">{selected.group} <span>v2.5.0</span></div>
        <h1>{selected.name}</h1>
        <p className="lead">{selected.description}</p>
        {page==='start' && <a className="gallery-feature" href={studio+'components/'}>Explore the component gallery ↗</a>}
        {item && <CopyPrompt key={item.name} item={item}/>}
        {item && <p><a href={studio+'components/#/'+item.name}>Try {item.name} in the gallery ↗</a></p>}
        {page === 'tokens' && <ThemeBuilder/>}
        {page === 'vue' && <>
          <p><a href={studio+'vue/'}>Open the Vue demo</a> · <a href={repo+'/tree/main/examples/nuxt'}>Nuxt starter</a></p>
          <Code text={'npm install vue@3 '+['css','dom','vue'].map(n=>studio+'npm/'+n+'.tgz').join(' ')}/>
          <Code text={`<script setup>
import {ref} from 'vue'
import '@caskstack/fjord-css'
import {FjordProvider, FjordSwitch} from '@caskstack/fjord-vue'
const enabled = ref(false)
</script>
<template>
  <FjordProvider material="glass">
    <FjordSwitch v-model="enabled" label="Weekly report" />
  </FjordProvider>
</template>`}/>
          <h2>Vue controls</h2>
          {vueControls.map(({name,description,code})=><details key={name}>
            <summary>{name}</summary><p>{description}</p><a href={studio+'components/#/Vue.'+name}>Try {name} ↗</a><Code text={code}/>
          </details>)}
          <h2>Nuxt plugin</h2><p>Register the plugin on both the server and the client. Load the stylesheet once.</p>
          <Code text={"import '@caskstack/fjord-css'\nimport {fjordNuxtPlugin} from '@caskstack/fjord-vue'\nexport default defineNuxtPlugin(fjordNuxtPlugin)"}/>
        </>}
        {demo && <><Water page={page}/><p className="hint">Open Actions to rename the draft. The dock links to each control’s reference.</p></>}
        {['theme','glass-designer','orb-designer'].includes(page) && <nav className="design-links fj-pane" data-fjord-material="frosted" aria-label="Designers">
          {link('theme','Theme')}{link('glass-designer','Glass')}{link('orb-designer','Orb')}
        </nav>}
        {visitedOrb && <div hidden={page !== 'orb-designer'}><OrbDesigner active={page==='orb-designer'}/></div>}
        <div hidden={page !== 'theme'}><ThemeDesigner/></div>
        {visitedControls && <div hidden={page !== 'controls'}><Controls/></div>}
        {visitedGlass && <div hidden={page !== 'glass-designer'}><GlassDesigner/></div>}
        <div hidden={!Object.hasOwn(workspaces,page)}>
          <Workspace page={page} appearance={appearance} onChange={setAppearance}>
            {page === 'dashboard' && <Dashboard/>}
            {visitedSchedule && <div hidden={page !== 'schedule'}><Schedule/></div>}
            {visitedWorkflow && <div hidden={page !== 'workflow'}><Workflow/></div>}
            <div hidden={page !== 'composer'}><Composer/></div>
            <div hidden={page !== 'planner'}><Planner/></div>
          </Workspace>
        </div>

        <div hidden={page !== 'playground'}><Playground/></div>
        {page === 'theme' || tools[page] ? null : item ? <div key={item.name}>
          {['Slider','RangeSlider','Stepper','SplitButton','Tabs','Navbar','Switch','Checkbox','RadioGroup','Autocomplete','MultiSelect','TextField','Select'].includes(item.name) &&
            <p><a href="#controls">Try this in the control gallery</a></p>}
          {['DataTable','DatePicker','TimePicker','DateRangePicker'].includes(item.name) &&
            <p><a href="#planner">Try this in the campaign planner</a></p>}
          {['RichTextEditor','FileUpload','Autocomplete','MultiSelect'].includes(item.name) &&
            <p><a href="#composer">Try this in the campaign composer</a></p>}
          {['KanbanBoard','VirtualGrid','TreeView','SplitPane','NotificationCenter','GlassSegmentedControl','GlassRadioGroup'].includes(item.name) &&
            <p><a href="#workflow">Try this in the campaign workflow</a></p>}
          {['Chart','DashboardBuilder','AssistantChat','CommandCenter','DonutChart','TrendChart','GlassRail','GlassFloatingPanel'].includes(item.name) &&
            <p><a href="#dashboard">Try this in the campaign dashboard</a></p>}
          {['Calendar','Scheduler'].includes(item.name) && <p><a href="#schedule">Try day, week, month and agenda views</a></p>}
          {['FjordProvider','Card','TextField','Button'].includes(item.name) && <MaterialPreview/>}
          {item.name==='Toolbar' && <ToolbarDemo/>}
          {item.name==='Drawer' && <Drawer material="frosted" placement="bottom" trigger="Open bottom sheet" title="Writing tips"><p>Keep your subject short.</p></Drawer>}
          {item.name==='Popover' && <Popover material="glass" tooltip trigger="What is reach?">Reach counts unique recipients.</Popover>}
          {item.name==='ThinkingOrb' && <p><a href="#orb-designer">Try the orb designer</a></p>}
          {item.name==='AmbientBackground' && <p><a href="#glass-designer">Try ambient skies in the glass designer</a></p>}
          {['AssistantChat','AgentRun','ToolApproval','RichTextEditor','FileUpload','NotificationCenter','ActivityPanel','Popover','Drawer','Dialog','Badge','Alert','Calendar','Scheduler','DatePicker','TimePicker','DateRangePicker','Table','DataTable','VirtualGrid','TreeView','SplitPane','KanbanBoard','DashboardBuilder','MetricCard','TrendChart','DonutChart','LineChart','BarChart','Chart','PeriodSwitcher'].includes(item.name) &&
            <p>Inherits the nearest <a href="#FjordProvider">FjordProvider</a> finish. Set <code>material="solid"</code> on this component for an opaque surface.</p>}
          {item.name==='PeriodSwitcher' && <p><a href="#dashboard">Try periods in the chart gallery</a></p>}
          {item.name==='DataGrid' && <GridDemo/>}
          {item.name==='GridActions' && <p><a href="#DataGrid">Try chart creation and downloads in the grid</a></p>}
          {item.name==='SmartForm' && <FormsDemo/>}
          {item.name==='WorkspaceShell' && <LayoutDemo/>}
          {item.name==='AnalyticsDashboard' && <AnalyticsDemo/>}
          <h2>Usage</h2>
          {item.package && <Code text={'npm install '+(item.package==='@caskstack/fjord-charts'?['charts']:['css','react','charts','workspace']).map(n=>studio+'npm/'+n+'.tgz').join(' ')}/>}
          <Code text={`import { ${item.name} } from '${item.package ?? '@caskstack/fjord-react'}'\n\n${item.code}`}/>
          {item.name === 'FjordProvider' && <>
            <h2>HTML and Go templates</h2>
            <Code text={'<section data-fjord-material="glass" data-fjord-background="aurora">\n  <button type="button" class="fj-button">Preview</button>\n</section>'}/>
            <p>Load the Fjord stylesheet once. Put the attributes on the page root to style the whole app. Set a different material on any supported control to override its section.</p>
          </>}
          <h2>Props and behavior</h2><p>{item.props}</p>
          {item.name.startsWith('Glass') && <p><a href="#glass-designer">Customize glass and export CSS</a></p>}
          {item.name === 'ThinkingOrb' && <p><a href="https://caskstack.github.io/fjord/lab/#orb-designer">Try the audio sample</a></p>}
          <p><a href="#start">Installation</a> · <a href="#theme">Theme designer</a> · <a href={studio}>Open Studio</a></p>
        </div> : <Intro/>}
      </main>
    </div>
  </>
}
createRoot(document.getElementById('docs')).render(<App/>)

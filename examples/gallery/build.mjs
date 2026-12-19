// Compile the same catalog examples we display. Never evaluate user-entered code.
import {build} from 'esbuild'
import {readdir,readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {compileTemplate} from 'vue/compiler-sfc'

const catalog=JSON.parse(await readFile('dist/registry.json','utf8'))
const folder='examples/gallery'
const out='dist/components'
await mkdir(out,{recursive:true})
await copyFile(folder+'/aurora.webp',out+'/aurora.webp')

const overrides={
  GlassSwitch:'<label style={{display:"flex",gap:16,alignItems:"center"}}>Night mode <GlassSwitch defaultChecked /></label>',
  GlassButton:'<GlassButton onClick={()=>setNote("Saved")}>Save changes</GlassButton>',
  GlassSegmentedControl:'<GlassSegmentedControl label="Period" defaultValue="week" options={[{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}]} />',
  ThinkingOrb:'<ThinkingOrb appearance="aurora" state="searching" size={112} label="Searching drafts" />',
  GlassSlider:'<label>Brightness <GlassSlider aria-label="Brightness" defaultValue={68} /></label>',
  GlassBadge:'<GlassBadge>● &nbsp; Live</GlassBadge>',
  Separator:'<div style={{display:"flex",gap:16}}>Today <Separator orientation="vertical" /> 8:30 AM</div>',
  GlassDropdown:'<GlassDropdown label="Actions" items={[{label:"Rename",onSelect:()=>setNote("Rename selected")},{label:"Archive",onSelect:()=>setNote("Archived")}]} />',
  GlassDock:'<GlassDock label="Sections" current={current} items={[{label:"Home",href:"#home"},{label:"Files",href:"#files"},{label:"Team",href:"#team"}]} />',
  Chart:'<Chart finish="glow" config={{kind:"radar",title:"Tasting scores by vintage",labels:["Fruit","Acidity","Tannin","Body","Finish","Aroma"],series:[{name:"2022 Pinot noir",values:[8.4,7.1,5.2,6.3,7.8,8.9]},{name:"2023 Pinot noir",values:[7.6,8.2,6.1,7.0,8.4,7.7]}]}} />',
  LineChart:'<LineChart title="Daily visits" data={[32,58,43,76,60,83,94].map((value,i)=>({label:["M","Tu","W","Th","F","Sa","Su"][i],value}))} />',
  Pagination:'<Pagination page={page} totalPages={4} onPageChange={setPage} />',
  Button:'<Button onClick={()=>setNote("Draft saved")}>Save draft</Button>',
}
function reactExample(item) {
  const {name}=item
  let body=(overrides[name]||item.code)
    .replace('<CommandPalette shortcut','<CommandPalette')
    .replace('name="channel"', 'name="'+name+'-channel"')
    .replace('rows={[{id:1,name:"Online",orders:64}]}','rows={[{id:1,name:"Online",orders:64},{id:2,name:"Retail",orders:42},{id:3,name:"Wholesale",orders:28}]}')
    .replaceAll('window.print()', 'setNote("Print requested")')
    .replaceAll('console.log(', 'setNote(')
    .replace('onClick={save}','onClick={()=>setNote("Saved")}')
    .replace('onSelect: duplicate','onSelect: ()=>setNote("Copy saved")')
    .replace('onSubmit={save}','onSubmit={event=>{event.preventDefault();setOpen(false);setNote("Saved")}}')
    .replace('onSubmit={() => {}}','onSubmit={() => {setNote("Submitted")}}')
  let setup=[]
  if(name==='GlassDialog'){
    setup.push('const [open,setOpen] = useState(false)')
    body='<button className="fj-button" onClick={()=>setOpen(true)}>Rename draft</button>\n'+body
  }
  if(name==='GlassToast'){
    setup.push('const [saved,setSaved] = useState(false)')
    body='<button className="fj-button" onClick={()=>setSaved(true)}>Show notification</button>\n'+body
  }
  if(name==='GlassDock') setup.push('const [current,setCurrent] = useState("#home")')
  if(name==='AgentRun'){
    // Replay the documented run one part at a time so the gallery shows each state.
    setup.push('const [shown,setShown] = useState(5)','const [answer,setAnswer] = useState("pending")',
      'const replay = () => {\n    setAnswer("pending")\n    for (let n = 0; n <= 5; n++) setTimeout(() => setShown(n), n * 900)\n  }')
    body='<button className="fj-button" data-variant="secondary" onClick={replay}>Replay</button>\n'+body
      .replace('state="waiting"','state={answer !== "pending" ? "done" : ["thinking","thinking","thinking","calling","writing","waiting"][shown]}')
.replace("subject: 'June summary' } },\n  ]}","subject: 'June summary' }, state: answer },\n  ].slice(0, shown)}")
      .replace("onApprove={id => setNote('Approved ' + id)}",'onApprove={() => setAnswer("approved")}')
      .replace("onDeny={id => setNote('Denied ' + id)}",'onDeny={() => setAnswer("denied")}')
  }
  if(name==='Pagination') setup.push('const [page,setPage] = useState(1)')
  if(name==='RollingNumber'){
    setup.push('const [total,setTotal] = useState(1280)')
    body='<button className="fj-button" data-variant="secondary" onClick={()=>setTotal(n=>n+347)}>Add sale</button>\n'+body.replace('value={1280}','value={total}')
  }
  if(body.includes('type="submit"')&&name!=='GlassDialog')
    body='<form onSubmit={e=>{e.preventDefault();setNote("Saved")}} onReset={()=>setNote("Reset")}>\n'+body+'\n</form>'
  if(/href:|href=/.test(body)||['Breadcrumb','Menu','WorkspaceShell'].includes(name)){
    body=`<div onClick={event=>{
  const link=event.target.closest("a")
  if(link){
    event.preventDefault()
    ${name==='GlassDock'?'setCurrent(link.hash)':'setNote(link.textContent+" selected")'}
  }
}}>
${body}
</div>`
  }
  if(body.includes('setNote(')){
    setup.unshift('const [note,setNote] = useState("")')
    body+='\n<small role="status">{note}</small>'
  }
  return `import '@caskstack/fjord-css'
${setup.length?"import {useState} from 'react'\n":""}import { ${name} } from '${item.package||'@caskstack/fjord-react'}'

export default function Example() {
${setup.map(line=>'  '+line+'\n').join('')}  return <>
    ${body.replaceAll('\n','\n    ')}
  </>
}`
}
function vueExample(item) {
  const name=item.exportName
  let body=item.code.replace("label:'Weekly'}]","label:'Weekly'},{value:'daily',label:'Daily'}]")
  if(name==='FjordProvider') body='<FjordProvider material="glass"><section class="fj-card">Glass surface</section></FjordProvider>'
  if(name==='FjordDialog') body='<button class="fj-button" @click="open=true">Preview</button>\n'+body
  if(name==='FjordButton') body='<FjordButton @click="saved=true">{{ saved ? "Saved" : "Save changes" }}</FjordButton>'
  const state={FjordDialog:{open:false},FjordField:{subject:'Northern lights'},FjordButton:{saved:false},FjordSelect:{frequency:'weekly'},FjordSwitch:{enabled:true},
    FjordToolApproval:{answer:'pending'},FjordAgentRun:{state:'waiting',parts:[
      {type:'user',id:'u',text:'How did June go?'},
      {type:'tool',id:'t',name:'search_orders',state:'done',summary:'June 2026'},
      {type:'text',id:'m',text:'June had 412 orders, up 8% on May.'},
      {type:'approval',id:'a',title:'Send this summary?',tool:'send_email'},
    ]}}[name]||{}
  const {code,errors}=compileTemplate({source:body,filename:name+'.vue',id:name})
  if(errors.length) throw errors[0]
  const entries=Object.entries(state)
  return {
    module:code+`\nimport { ${name} } from '@caskstack/fjord-vue'
export default {components:{${name}},data:()=> (${JSON.stringify(state)}),render}`,
    code:`<script setup>
import '@caskstack/fjord-css'
${entries.length?"import {ref} from 'vue'\n":""}import { ${name} } from '@caskstack/fjord-vue'
${entries.map(([k,v])=>'const '+k+' = ref('+JSON.stringify(v)+')\n').join('')}</script>

<template>
  ${body.replaceAll('\n','\n  ')}
</template>`
  }
}

const examples=new Map()
const items=catalog.components.map((item,i)=>{
  const vue=item.group==='Vue'
  const example=vue?vueExample(item):{code:reactExample(item)}
  examples.set('demo:'+i,example.module||example.code)
  return {...item,code:example.code,reference:item.code,properties:undefined,signature:undefined}
})
const index=items.map((_,i)=>'import Demo'+i+' from "demo:'+i+'"').join('\n')+
  '\nexport default ['+items.map((item,i)=>`{... ${JSON.stringify(item)},Demo:Demo${i}}`).join(',')+']'
await build({
  external:['./aurora.webp'],entryPoints:[folder+'/gallery.jsx'],bundle:true,minify:true,jsx:'automatic',format:'esm',
  outfile:out+'/gallery.js',define:{BLOCK_SOURCE:JSON.stringify(await readFile('packages/cli/starters/report.tsx','utf8')),
    __VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},
  plugins:[{name:'catalog',setup(b){
    b.onResolve({filter:/^(catalog$|demo:)/},({path})=>({path,namespace:'examples'}))
    b.onLoad({filter:/.*/,namespace:'examples'},({path})=>({
      contents:path==='catalog'?index:examples.get(path),loader:'jsx',resolveDir:process.cwd()
    }))
  }}]
})
const html=await readFile(folder+'/index.html','utf8')
await writeFile(out+'/index.html',html.replaceAll('VERSION',catalog.version).replaceAll('fjord-og.jpg',(await readdir('dist')).find(f=>f.startsWith('fjord-og-'))))

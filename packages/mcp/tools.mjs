import registry from '../../dist/registry.json'
export const {version,components,docs,site,tokens}=registry
const text={type:'string',minLength:1,maxLength:128}
const choice=(...values)=>({type:'string',enum:values})
const number=(minimum,maximum)=>({type:'number',minimum,maximum})
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'}
const mode=choice('light','dark')
const motion=choice('liquid','spring','soft','reduced','none')
const material=choice('glass','frosted','crystal','elevated','solid')
const paging={offset:{type:'integer',minimum:0,maximum:10000},limit:{type:'integer',minimum:1,maximum:50}}
const control={name:text}
const tools=[]
const handlers=new Map()
function register(name,description,properties,required,run) {
  const inputSchema={type:'object',properties,required,additionalProperties:false}
  tools.push({name,description,inputSchema,annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}})
  handlers.set(name,{inputSchema,run})
}
export {tools}
export function call(name,args={}) {
  const handler=handlers.get(name)
  if(!handler) throw Error('Unknown Fjord tool')
  const {properties,required}=handler.inputSchema
  if(!args || typeof args!=='object' || Array.isArray(args)) throw Error('Expected an argument object')
  for(const key of required) if(!Object.hasOwn(args,key)) throw Error('Missing '+key)
  for(const [key,v] of Object.entries(args)) {
    if(!Object.hasOwn(properties,key)) throw Error('Unexpected argument '+key)
    const s=properties[key]
    if((s.type==='integer' ? !Number.isInteger(v) : typeof v!==s.type) ||
       (s.enum && !s.enum.includes(v)) || (s.pattern && !new RegExp(s.pattern).test(v)) ||
       (s.minLength && (!v.trim() || v.length>s.maxLength)) ||
       (s.minimum!==undefined && (!Number.isFinite(v)||v<s.minimum||v>s.maximum))) throw Error('Invalid '+key)
  }
  return {version,...handler.run(args)}
}

function find(name) {
  const component=components.find(c=>c.name.toLowerCase()===name.trim().toLowerCase())
  if(!component) throw Error('Unknown component. Use search_components to find an export.')
  return component
}
function page(items,{offset=0,limit=20}) {
  return {total:items.length,nextOffset:offset+limit<items.length?offset+limit:null,
    items:items.slice(offset,offset+limit).map(({name,group,description,url})=>({name,group,description,url}))}
}
register('list_components','List Fjord React controls by group with pagination.',
  {...paging,group:choice(...new Set(components.map(c=>c.group)))},[],a=>page(components.filter(c=>!a.group||c.group===a.group),a))

register('search_components','Search names, categories, descriptions and props by keyword.',
  {query:text,...paging},['query'],a=>{
    const words=a.query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    const score=c=>words.reduce((n,w)=>n+(c.name.toLowerCase().includes(w)?5:
      (c.group+' '+c.description+' '+c.props).toLowerCase().includes(w)?1:0),0)
    return page(components.filter(score).sort((a,b)=>score(b)-score(a)),a)
  })

register('get_component','Inspect one export, its Fjord-specific props, required fields and React types.',
  control,['name'],({name})=>{
    const {code,...component}=find(name)
    const packages=component.package?[component.package]:['@caskstack/fjord-react','@caskstack/fjord-css']
    return {component,dependencies:['react@19','react-dom@19',...packages]}
  })
register('get_example','Get the documented JSX snippet and import. Provide application handlers and data as needed.',
  control,['name'],({name})=>{
    const c=find(name)
    const css=c.package?'':"import '@caskstack/fjord-css'\n"
    return {url:c.url,imports:css+"import { "+c.name+" } from '"+(c.package??'@caskstack/fjord-react')+"'",jsx:c.code,notes:c.props}
  })
register('get_theme','Return Fjord CSS tokens for a preset and material.',
  {preset:choice('light','dark','contrast'),material},[],({preset='light',material='glass'})=>({
    preset,material,tokens:{...tokens.base,...tokens[preset],...tokens[material]},url:docs+'#FjordProvider'
  }))

register('configure_glass','Build CSS and data attributes. Blur is in px, saturation is a percentage, tint is six-digit hex.',
  {material,mode,motion,blur:number(0,48),saturation:number(0,300),elasticity:number(0,1),tint:color,opacity:number(0,1)},[],
  ({material='glass',mode='dark',motion='liquid',blur,saturation,elasticity,tint,opacity=.25})=>{
    const styles=[]
    if(blur!==undefined) styles.push('--fj-glass-blur: '+blur+'px')
    if(saturation!==undefined) styles.push('--fj-glass-saturation: '+saturation+'%')
    if(elasticity!==undefined) styles.push('--fj-glass-elasticity: '+elasticity)
    if(tint) styles.push('--fj-glass-tint: '+tint+Math.round(opacity*255).toString(16).padStart(2,'0'))
    return {attributes:{'data-fjord-material':material,'data-fjord-mode':mode,'data-fjord-motion':motion},
      css:styles.length?'.fjord-theme { '+styles.join('; ')+'; }':'',url:docs+'#glass-designer'}
  })

const layouts={
  dashboard:['MetricCard','<MetricCard label="Delivered" value="1,840" /><MetricCard label="Visits" value="382" /><MetricCard label="New members" value="24" />'],
  form:['Button, Card, TextField','<Card><form><TextField name="email" type="email" label="Email" required /><Button type="submit">Subscribe</Button></form></Card>'],
  settings:['Card, GlassSwitch','<Card><label>Weekly digest <GlassSwitch defaultChecked /></label></Card>']
}
register('generate_layout','Return a responsive React 19 starter. No files are written.',
  {layout:choice(...Object.keys(layouts)),material,mode,motion},['layout'],
  ({layout,material='glass',mode='dark',motion='liquid'})=>{
    const [imports,body]=layouts[layout]
    return {filename:'FjordView.tsx',code:`import '@caskstack/fjord-css'
import { FjordProvider, ${imports} } from '@caskstack/fjord-react'

export default function FjordView() {
  return <FjordProvider material="${material}" theme="${mode}" background="fjord" data-fjord-motion="${motion}">
    <main style={{padding:'1rem'}}>
      <h1>${layout[0].toUpperCase()+layout.slice(1)}</h1>
      <div style={{display:'grid', gap:'1rem', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,16rem),1fr))'}}>
        ${body}
      </div>
    </main>
  </FjordProvider>
}`}
  })

function luminance(hex) {
  return hex.slice(1).match(/../g).reduce((sum,pair,i)=>{
    const n=parseInt(pair,16)/255
    return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
  },0)
}
register('check_accessibility','Review reported control behavior and optional rendered opaque text/background colors (#RRGGBB). This is a partial check, not a page audit.',
  {name:text,accessibleName:{type:'boolean'},keyboardOperable:{type:'boolean'},visibleFocus:{type:'boolean'},
    reducedMotion:{type:'boolean'},foreground:color,background:color,largeText:{type:'boolean'}},['name'],a=>{
    const c=find(a.name)
    const issues=[],untested=[]
    for(const [key,hint] of Object.entries({accessibleName:'Provide an accessible name for interactive controls.',
      keyboardOperable:'Support keyboard operation.',visibleFocus:'Keep focus visible and unobscured.',
      reducedMotion:'Respect reduced motion preferences.'})){
      if(a[key]===false) issues.push(hint)
      if(a[key]===undefined) untested.push(key)
    }
    let contrast
    if(a.foreground && a.background) {
      const l=luminance(a.foreground),r=luminance(a.background)
      contrast=(Math.max(l,r)+.05)/(Math.min(l,r)+.05)
      if(contrast<(a.largeText?3:4.5)) issues.push('Increase text contrast against the rendered backdrop.')
    } else if(a.foreground||a.background) throw Error('Supply both foreground and background')
    else untested.push('text contrast')
    return {name:c.name,issues,untested,contrast,notes:c.props,
      scope:'Partial review only. Test real keyboard behavior and sample every glass background in the rendered app.'}
  })

register('get_installation','Get setup commands for React, Charts, DOM, HTML, Laravel or Go. No downloads or commands are executed.',
  {framework:choice('react','charts','dom','html','laravel','go')},['framework'],({framework})=>{
    const base=site+'npm/'
    const guide='https://github.com/CaskStack/fjord/tree/main/'
    const files=framework==='charts'?['charts']:framework==='react'?['css','react']:framework==='html'?['css']:['css','dom']
    return {framework,command:'npm install '+(framework==='react'||framework==='charts'?'react@19 react-dom@19 ':'')+files.map(f=>base+f+'.tgz').join(' '),
      entry:framework==='charts'?"import { Chart } from '@caskstack/fjord-charts'":"import '@caskstack/fjord-css'"+(files.includes('dom')?"\nimport {mountFjord} from '@caskstack/fjord-dom'\nmountFjord(document)":''),
      guide:framework==='laravel'?guide+'integrations/laravel':framework==='go'?guide+'examples/laravel-go':docs,
      manifest:base+'release.json',note:'These URLs track the current release. Verify the manifest version before installation.'}
  })

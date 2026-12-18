import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import worker from '../packages/mcp/dist/worker.mjs'
import * as react from '../packages/react/dist/index.js'

const registry=JSON.parse(readFileSync('dist/registry.json'))
const endpoint=new URL('https://fjord.example/mcp')
const post=(body,headers={})=>worker.fetch(new Request(endpoint,{method:'POST',
  headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)}))
const rpc=(method,params={})=>({jsonrpc:'2.0',id:1,method,params})
const client=()=>new Client({name:'fjord-release',version:'1.0.0'})
const run=async(c,name,args={})=>{
  const r=await c.callTool({name,arguments:args})
  assert.ok(!r.isError,r.content[0].text)
  assert.deepEqual(JSON.parse(r.content[0].text),r.structuredContent)
  assert.equal(r.structuredContent.version,registry.version)
  return r.structuredContent
}

test('registry and index track the public React surface without build paths',()=>{
  assert.deepEqual(registry.components.filter(c=>!c.package).map(c=>c.name).sort(),Object.keys(react).sort())
  assert.ok(!JSON.stringify(registry).includes(process.cwd()))
  const index=readFileSync('dist/llms.txt','utf8')
  for(const c of registry.components) assert.ok(c.code && c.signature && index.includes(c.url))
})

for(const args of [['packages/mcp/fjord-mcp.mjs'],['packages/cli/fjord.mjs','mcp'],null]){
  test('MCP SDK discovery and calls via '+(args?.join(' ')??'HTTP'),async t=>{
    const c=client()
    t.after(()=>c.close())
    await c.connect(args?new StdioClientTransport({command:process.execPath,args}):
      new StreamableHTTPClientTransport(endpoint,{fetch:(url,init)=>worker.fetch(new Request(url,init))}))
    const {tools}=await c.listTools()
    assert.equal(tools.length,9)
    assert.ok(tools.every(x=>x.annotations.readOnlyHint))
    const list=await run(c,'list_components',{limit:4})
    assert.equal(list.total,registry.components.length)
    assert.equal(list.nextOffset,4)
    assert.equal((await run(c,'search_components',{query:'glass dialog'})).items[0].name,'GlassDialog')
    const data=await run(c,'list_components',{group:'Data and scheduling',limit:50})
    for(const name of ['MetricCard','LineChart','BarChart','TrendChart','DonutChart','Chart']) {
      assert.ok(data.items.some(item=>item.name===name),name)
    }
    for(const query of ['heatmap','sparkline','sankey','radar']) {
      assert.ok((await run(c,'search_components',{query})).items.some(item=>item.name==='Chart'))
    }
    const grid=await run(c,'get_component',{name:'DataGrid'})
    assert.ok(grid.component.properties.some(p=>p.name==='columns' && p.required))
    assert.ok(grid.dependencies.includes('@caskstack/fjord-charts'))
    assert.equal((await run(c,'list_components',{group:'Vue'})).total,15)
    const vue=await run(c,'get_example',{name:'Vue.FjordSwitch'})
    assert.match(vue.imports,/fjord-vue/)
    assert.match(vue.template,/v-model/)
    for(const framework of ['vue','nuxt','workspace']){
      const setup=await run(c,'get_installation',{framework})
      assert.ok(setup.command.includes(framework==='workspace'?'workspace.tgz':'vue.tgz'))
    }
    const chart=await run(c,'get_component',{name:'Chart'})
    assert.ok(chart.component.properties.some(p=>p.required && p.name==='config'))
    assert.equal(chart.component.variants.length,15)
    assert.ok(chart.component.variants.includes('stacked-area'))
    assert.ok(chart.dependencies.includes('@caskstack/fjord-charts'))
    assert.match((await run(c,'get_installation',{framework:'charts'})).command,/charts\.tgz/)
    const {component}=await run(c,'get_component',{name:'glassdialog'})
    assert.ok(component.properties.some(p=>p.name==='open' && p.required && p.type==='boolean'))
    assert.match((await run(c,'get_example',{name:'GlassSwitch'})).jsx,/GlassSwitch/)
    assert.equal((await run(c,'get_theme',{material:'frosted'})).tokens['--fj-material-blur'],'16px')
    assert.match((await run(c,'configure_glass',{blur:8})).css,/8px/)
    assert.match((await run(c,'get_installation',{framework:'react'})).command,/react.tgz/)
    const audit=await run(c,'check_accessibility',{name:'Button',foreground:'#cccccc',background:'#ffffff',visibleFocus:false})
    assert.equal(audit.issues.length,2)
    assert.match((await run(c,'generate_layout',{layout:'dashboard'})).code,/MetricCard/)
    for(const [name,params] of [['get_component',{name:'Unknown'}],['configure_glass',{blur:-1}],
      ['generate_layout',{layout:'toString'}],['list_components',{offset:.5}],['get_theme',{file:'/tmp'}]]) {
      assert.ok((await c.callTool({name,arguments:params})).isError)
    }
  })
}

test('stateless discovery, notifications, validation and HTTP boundaries',async()=>{
  const response=await post(rpc('server/discover'))
  assert.ok((await response.json()).result.supportedVersions.includes('2026-07-28'))
  assert.equal((await post({jsonrpc:'2.0',method:'notifications/initialized'})).status,202)
  assert.equal((await post(rpc('tools/list'),{Origin:'https://unknown.example'})).status,403)
  assert.equal((await post('a'.repeat(65537))).status,413)
  assert.equal((await post(rpc('tools/list'),{'MCP-Method':'tools/call'})).status,400)
  assert.equal((await worker.fetch(new Request(endpoint))).status,405)
  assert.equal((await (await post(rpc('tools/list'),{'MCP-Protocol-Version':'unknown'})).json()).error.code,-32022)
})

test('generated starter layouts type-check against the actual React package',async t=>{
  const dir=mkdtempSync('tests/.mcp-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const example=await post(rpc('tools/call',{name:'get_example',arguments:{name:'Chart'}}))
  const {imports,jsx}=(await example.json()).result.structuredContent
  const files=[dir+'/charts.tsx']
  writeFileSync(files[0],imports+'\nexport default () => '+jsx)
  for(const name of ['SmartForm','DataGrid','GridActions','WorkspaceShell','AnalyticsDashboard']){
    const response=await post(rpc('tools/call',{name:'get_example',arguments:{name}}))
    const {imports,jsx}=(await response.json()).result.structuredContent
    files.push(dir+'/'+name+'.tsx')
    writeFileSync(files.at(-1),imports+'\nexport default () => '+jsx)
  }
  for(const layout of ['dashboard','settings','form']){
    const res=await post(rpc('tools/call',{name:'generate_layout',arguments:{layout}}))
    const file=dir+'/'+layout+'.tsx'
    files.push(file)
    writeFileSync(file,(await res.json()).result.structuredContent.code)
  }
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--strict','--noEmit','--target','ES2022','--module','esnext','--moduleResolution','bundler','--jsx','react-jsx','--skipLibCheck',...files],{stdio:'inherit'})
})

import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const base=new URL(process.argv[2] || 'https://fjordui.com')
const url=path=>new URL(path,base)
async function get(path) {
  const response=await fetch(url(path))
  assert.equal(response.status,200,path)
  return response
}
const manifest=await (await get('/npm/release.json')).json()
const catalog=await (await get('/registry.json')).json()
assert.equal(catalog.site,'https://fjordui.com/')
assert.equal(catalog.version,manifest.version)
for(const path of ['/','/studio/','/components/','/docs/','/docs/'+manifest.version+'/','/lab/']) {
  const html=await (await get(path)).text()
  assert.ok(html.includes('https://fjordui.com/fjord-og-'),path)
  assert.ok(!html.includes('https://caskstack.github.io/fjord/'),path)
}
for(const path of ['/components/gallery.js','/components/gallery.css','/components/aurora.webp','/vue/','/vue/main.js','/vue/main.css','/docs/1.3.0/','/fjord-og.jpg','/llms.txt']) await get(path)
assert.equal((await fetch(url('/missing.tgz'))).status,404)
for(const pkg of manifest.packages) {
  const bytes=await (await get('/npm/'+pkg.file)).arrayBuffer()
  assert.equal(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'),pkg.sha256,pkg.file)
}
if(base.hostname==='fjordui.com') {
  const www=await fetch('https://www.fjordui.com/docs/?test=1',{redirect:'manual'})
  assert.equal(www.status,308)
  assert.equal(www.headers.get('location'),'https://fjordui.com/docs/?test=1')
}
const endpoint=url('/mcp')
for(const path of ['/mcp','/mcp/']) {
  const headers={Accept:'text/html,application/xhtml+xml,*/*;q=0.8'}
  const page=await fetch(url(path),{headers})
  assert.equal(page.status,200)
  assert.match(page.headers.get('content-type'),/^text\/html/)
  assert.ok((await page.text()).includes('<code>https://fjordui.com/mcp</code>'))
  assert.equal((await fetch(url(path),{method:'HEAD',headers})).status,200)
}
for(const accept of ['*/*','text/event-stream','text/html, text/event-stream']) {
  assert.equal((await fetch(endpoint,{headers:{accept}})).status,405)
}
assert.equal((await fetch(endpoint,{method:'POST',headers:{Origin:'https://unrelated.example'}})).status,403)
const client=new Client({name:'fjord-check',version:'1.0.0'})
try {
  await client.connect(new StreamableHTTPClientTransport(endpoint))
  assert.equal(client.getServerVersion().version,manifest.version)
  const {tools}=await client.listTools()
  assert.equal(tools.length,9)
  assert.ok(tools.every(t=>t.annotations.readOnlyHint))
  const run=async(name,args)=> {
    const reply=await client.callTool({name,arguments:args})
    assert.ok(!reply.isError,JSON.stringify(reply.content))
    return reply.structuredContent
  }
  assert.equal((await run('list_components',{limit:1})).total,catalog.components.length)
  for(const name of ['DataGrid','Vue.FjordButton','Chart']) {
    const {component}=await run('get_component',{name})
    assert.ok(component.url.startsWith(catalog.docs))
  }
  const setup=await run('get_installation',{framework:'workspace'})
  assert.ok(setup.command.includes('https://fjordui.com/npm/workspace.tgz'))
  console.log('Fjord',manifest.version,manifest.packages.length,'archives,',tools.length,'MCP tools,',catalog.components.length,'components verified')
} finally {await client.close()}

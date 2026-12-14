import {respond} from './protocol.mjs'
import {docs,version,components,tools} from './tools.mjs'

// Stateless Streamable HTTP. The hosting gateway handles authentication.
export default {
  async fetch(request) {
    const {pathname,origin}=new URL(request.url)
    if(pathname==='/' && request.method==='GET') return new Response(home,{
      headers:{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}})
    if(pathname!=='/mcp') return new Response(null,{status:404})
    if(request.method!=='POST') return new Response(null,{status:405,headers:{Allow:'POST'}})
    const from=request.headers.get('Origin')
    if(from && from!==origin) return new Response(null,{status:403})
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return new Response(null,{status:415})
    const reader=request.body?.getReader()
    const decoder=new TextDecoder()
    let line='',size=0
    while(reader) {
      const {done,value}=await reader.read()
      if(done) break
      size+=value.length
      if(size>65536) {
        await reader.cancel()
        return new Response(null,{status:413})
      }
      line+=decoder.decode(value,{stream:true})
    }
    const response=respond(line+decoder.decode(),request.headers)
    if(!response) return new Response(null,{status:202})
    return Response.json(response,{status:response.error?.code===-32700||response.error?.code===-32600?400:200,
      headers:{'cache-control':'no-store'}})
  }
}

const home=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Fjord MCP</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#edfaff;background:radial-gradient(ellipse at 88% 5%,#184956,transparent 54%),#071828;font:17px/1.55 system-ui,sans-serif}
main{width:min(90%,62rem);margin:auto;padding:3rem 0 5rem}header,li{display:flex;gap:1rem;justify-content:space-between;align-items:baseline}
header{border-bottom:1px solid #ffffff40;padding-bottom:1rem}a,code{color:#93f1de}a:focus-visible{outline:3px solid white;outline-offset:3px}
h1{font-size:clamp(3rem,10vw,6rem);letter-spacing:-.065em;line-height:1.05;margin:3rem 0 1rem}p{max-width:40rem;color:#c8dcea}blockquote{margin:2rem 0 3rem;padding:1.5rem 2rem;border-radius:1.5rem;background:#d1faff0c;border:1px solid #bcfffa40;box-shadow:inset 0 1px #fff5;font-size:1.35rem}ul{list-style:none;padding:0}li{border-top:1px solid #ffffff30;padding:1rem 0}li span{flex:0 1 66%;color:#c8dcea}code{font-size:1rem}@media(max-width:680px){li{display:grid;gap:.35rem}blockquote{padding:1rem}}
</style></head><body><main><header><strong>Fjord UI · v${version}</strong><a href="${docs}">Component manual ↗</a></header>
<h1>Fjord MCP</h1><p>Explore ${components.length} React components from your assistant. Connect Fjord MCP under Plugins, then try this request.</p>
<blockquote>Build a dark glass dashboard for a campaign. Show me the React code and how to check keyboard focus.</blockquote>
<h2>Available tools</h2><p>These tools use the bundled Fjord reference. They can return code without reading your project or changing files.</p>
<ul>${tools.map(t=>'<li><code>'+t.name+'</code><span>'+t.description+'</span></li>').join('')}</ul>
<a href="https://github.com/CaskStack/fjord/blob/main/packages/mcp/README.md">Local setup guide ↗</a></main></body></html>`

import mcp from './dist/mcp.mjs'
import guide from './guide.html'

export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    if(url.hostname==='www.fjordui.com') {
      url.hostname='fjordui.com'
      return Response.redirect(url.href,308)
    }
    if(url.pathname==='/mcp' || url.pathname==='/mcp/') {
      // MCP clients can probe for a server event stream with GET.
      const accepts=(request.headers.get('accept') || '').toLowerCase().split(',')
        .map(part=>part.split(';')[0].trim())
      if(['GET','HEAD'].includes(request.method) && !accepts.includes('text/event-stream') &&
        (accepts.includes('text/html') || request.headers.get('sec-fetch-mode')==='navigate')) {
        return new Response(request.method==='HEAD'?null:guide,{headers:{
          'Content-Type':'text/html; charset=utf-8',
          'Cache-Control':'no-store',
          'Vary':'Accept, Sec-Fetch-Mode',
          'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
          'X-Content-Type-Options':'nosniff'
        }})
      }
      if(url.pathname==='/mcp/') {
        url.pathname='/mcp'
        return mcp.fetch(new Request(url,request))
      }
      return mcp.fetch(request)
    }
    if(!['GET','HEAD'].includes(request.method))
      return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
    const asset=await env.ASSETS.fetch(request)
    const response=new Response(asset.body,asset)
    response.headers.set('X-Content-Type-Options','nosniff')
    response.headers.set('Referrer-Policy','strict-origin-when-cross-origin')
    response.headers.set('Cache-Control','public, max-age=0, must-revalidate')
    if(asset.ok && url.pathname.endsWith('.tgz')) {
      response.headers.set('Content-Type','application/gzip')
      response.headers.set('Access-Control-Allow-Origin','*')
    }
    return response
  }
}

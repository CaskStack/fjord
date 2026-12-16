import mcp from './dist/mcp.mjs'

export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    if(url.hostname==='www.fjordui.com') {
      url.hostname='fjordui.com'
      return Response.redirect(url.href,308)
    }
    if(url.pathname==='/mcp') return mcp.fetch(request)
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

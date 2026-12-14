import {tools,call,version} from './tools.mjs'

const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const supportedVersions=['2026-07-28',...legacy]
const serverInfo={name:'fjord',title:'Fjord UI',version}
const capabilities={tools:{}}
const failure=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,data}})

export function respond(line,headers) {
  let request
  try { request=JSON.parse(line) } catch { return failure(null,-32700,'Parse error') }
  if(request?.jsonrpc!=='2.0' || typeof request.method!=='string' ||
    ('id' in request && typeof request.id!=='string' && !Number.isSafeInteger(request.id))) {
    return failure(null,-32600,'Invalid request')
  }
  const {id,method,params={}}=request
  if(id===undefined) return
  if(!params||typeof params!=='object'||Array.isArray(params)) return failure(id,-32602,'Invalid params')
  const protocol=params._meta?.['io.modelcontextprotocol/protocolVersion']
  const header=headers?.get('MCP-Protocol-Version')
  const requested=protocol??header
  if(requested && !supportedVersions.includes(requested)){
    return failure(id,-32022,'Unsupported protocol version',{requested,supported:supportedVersions})
  }
  if((protocol&&header&&protocol!==header) ||
    (headers?.has('MCP-Method')&&headers.get('MCP-Method')!==method) ||
    (headers?.has('MCP-Name')&&headers.get('MCP-Name')!==params.name)) {
    return failure(id,-32600,'Mismatched MCP headers')
  }
  let result
  switch(method) {
    case 'server/discover':
      result={serverInfo,capabilities,supportedVersions}
      break
    case 'initialize':
      result={serverInfo,capabilities,protocolVersion:legacy.includes(params.protocolVersion)?params.protocolVersion:legacy[0]}
      break
    case 'ping': result={}; break
    case 'tools/list': result={tools}; break
    case 'tools/call':
      if(!tools.some(t=>t.name===params.name)) return failure(id,-32602,'Unknown tool')
      try {
        const structuredContent=call(params.name,params.arguments)
        result={structuredContent,content:[{type:'text',text:JSON.stringify(structuredContent)}]}
      } catch(error) {
        result={isError:true,content:[{type:'text',text:error.message}]}
      }
      break
    default: return failure(id,-32601,'Method not found')
  }
  return {jsonrpc:'2.0',id,result}
}

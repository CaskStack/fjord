// Shared by the React and Vue hosts. Only the host can change its report.
export const questions = ['What changed between weeks?', 'Which group leads?', 'Summarize this report']
const number = value => value.toLocaleString('en-US')
const sum = (rows,key='amount') => rows.reduce((n,row)=>n+row[key],0)

function pause(signal,ms) {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve()},ms)
    function cancel() { clearTimeout(timer); reject(signal.reason) }
    signal.addEventListener('abort',cancel,{once:true})
  })
}

// The fixture has access only to the selected rows and a comparison period.
export async function* simulate({report,other,period,group,question,fail},signal) {
  const rows=report.rows
  const [first,second]=report.measures
  await pause(signal,320)
  yield {state:'searching'}
  const input={report:report.title,period,group}
  await pause(signal,360)
  yield {state:'calling',input}
  await pause(signal,400)
  if(fail) throw new Error('Simulated report lookup failed')
  const amount=sum(rows)
  const comparison=sum(rows,'comparison')
  const groups=[...new Set(rows.map(r=>r.group))].map(name=>{
    const subset=rows.filter(r=>r.group===name)
    return {name,count:subset.length,total:sum(subset)}
  }).sort((a,b)=>b.total-a.total)
  const leader=groups[0]
  const top=rows.reduce((a,b)=>a.amount>=b.amount?a:b)
  const delta=amount-sum(other)
  const baseline=period==='This week'?'last week':'this week'
  const before=new Map(other.map(r=>[r.name,r.amount]))
  const driver=rows.map(r=>({name:r.name,diff:r.amount-(before.get(r.name)??0)}))
    .sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))[0]
  const change=delta ? number(Math.abs(delta))+(delta>0?' higher':' lower')+' than '+baseline : 'unchanged from '+baseline
  const result={records:rows.length,[first]:amount,[second]:comparison}
  const trend=first+' totaled '+number(amount)+', '+change+'.'
  const detail=driver.diff ? driver.name+' had the largest shift ('+(driver.diff>0?'+':'−')+number(Math.abs(driver.diff))+').' :
    'Every record matched the comparison week.'
  const share=groups.length===1 ? leader.name+' accounts for every selected record.' :
    leader.name+' leads with '+number(leader.total)+' of '+number(amount)+' ('+Math.round(100*leader.total/amount)+'%).'
  const overview=number(rows.length)+' records · '+first+' '+number(amount)+' · '+second+' '+number(comparison)+'.'
  const highlight=top.name+' contributed the most at '+number(top.amount)+'.'
  const sentences=question===questions[0] ? [trend,detail,share] :
    question===questions[1] ? [share,highlight] : [overview,highlight,share]
  for(const sentence of sentences){
    for(const chunk of sentence.match(/(?:\S+\s*){1,4}/g)){
      yield {state:'writing',chunk:chunk.trimEnd()+' ',result}
      await pause(signal,80)
    }
  }
  yield {state:'report',result,groups,suggestion:group==='All'?leader.name:'All'}
}

// Tool details are rendered and counted as JSON in both hosts.
const copy=value=>value==null?value:JSON.parse(JSON.stringify(value))
const initial=()=>({state:'idle',text:''})
const active=['thinking','searching','calling','writing']
export function createSession(publish,transport=simulate) {
  let run=initial(), controller, request, sequence=0
  function update(patch) {
    run={...run,...patch}
    publish(run)
  }
  function cancel() {
    const previous=controller
    controller=null
    previous?.abort()
  }
  function reset() {
    cancel()
    request=null
    run=initial()
    publish(run)
  }
  async function start(params) {
    if(controller || run.state==='waiting') return
    const current=new AbortController()
    controller=current
    request=params
    const id=String(++sequence)
    run=initial()
    update({state:'thinking',id,question:params.question,period:params.period,group:params.group})
    try {
      const allowed=new Set(params.report.rows.map(row=>row.group))
      let report
      for await(const event of transport(params,current.signal)) {
        if(controller!==current) return
        if(report) throw new Error('Unexpected event after report')
        if(event.state==='report') {
          const {groups,suggestion}=event
          if(!Array.isArray(groups) || !groups.length || suggestion===params.group ||
            (suggestion!=='All' && !allowed.has(suggestion))) throw new Error('Invalid report')
          const rows=[]
          for(const {name,count,total} of groups) {
            if(!allowed.delete(name) || !Number.isSafeInteger(count) || count<0 ||
              !Number.isFinite(total)) throw new Error('Invalid group')
            rows.push({name,count,total})
          }
          report={groups:rows,suggestion}
        } else if(event.state==='writing') {
          if(typeof event.chunk!=='string') throw new Error('Invalid text')
          update({state:'writing',text:run.text+event.chunk,result:copy(event.result)})
        } else if(event.state==='searching'||event.state==='calling') {
          update({state:event.state,input:copy(event.input)})
        } else throw new Error('Unknown event')
      }
      if(controller!==current) return
      if(!report || !run.text.trim()) throw new Error('Incomplete report')
      controller=null
      update({state:'waiting',report})
    } catch {
      if(controller!==current) return
      cancel()
      update({state:'error',text:'',report:null})
    }
  }
  function stop() {
    if(!controller && run.state!=='waiting') return
    cancel()
    update({state:'stopped',report:null,text:''})
  }
  function retry() {
    if(request && ['error','stopped'].includes(run.state)) return start({...request,fail:false})
  }
  function decide(id,approved,apply) {
    if(run.state!=='waiting'||id!==run.id) return
    const next=run.report.suggestion
    update({state:'done',decision:approved?'approved':'denied'})
    if(approved) apply(next)
  }
  function undo(apply) {
    if(run.decision!=='approved') return
    const original=run.group
    update({decision:'undone'})
    apply(original)
  }
  return {start,stop,retry,decide,undo,reset,cancel}
}

export function agentView(run,scope='Report') {
  const {state,question,text,input,result,report,decision,id}=run
  const busy=active.includes(state)
  const parts=[]
  if(question){
    parts.push({type:'user',id:'question',text:question})
    const step=report?3:result?2:input?1:0
    parts.push({type:'steps',id:'steps',label:scope+' · '+run.period+' · '+run.group,
      steps:['Find matching records','Calculate totals','Write summary'].map((title,i)=>({
        id:String(i),title,state:i<step?'done':state==='stopped'?'skipped':
          i>step?'pending':state==='error'?'error':'active',
      }))})
    if(input && state!=='stopped') parts.push({type:'tool',id:'read',name:'report.summary',input,
      state:state==='error'?'error':result?'done':'running',output:result,
      error:state==='error'?'Report lookup failed. No filters changed.':undefined})
    if(text) parts.push({type:'text',id:'summary',text,streaming:state==='writing'})
    if(report) {
      const title=report.suggestion==='All'?'Show all groups?':'Filter to '+report.suggestion+'?'
      if(decision==='undone') parts.push({type:'text',id:'undo',text:'Original filter restored.'})
      else parts.push({type:'approval',id,title,description:'Changes the visible records for '+run.period.toLowerCase()+'. You can undo this filter.',
        state:decision??'pending'})
    }
  }
  return {busy,props:{label:scope+' assistant',state,parts,usage:question?
    {used:Math.ceil((question.length+text.length+JSON.stringify(result??{}).length)/4),limit:1024}:undefined}}
}

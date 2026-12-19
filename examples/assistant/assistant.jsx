import {useLayoutEffect,useRef,useState} from 'react'
import {AgentRun} from '@caskstack/fjord-react'
import {agentView,createSession,questions} from './session.mjs'

export function AssistedReport({report,other,period,group,apply,children,transport,active=true,entry=false}) {
  const [open,setOpen]=useState(false)
  const [question,ask]=useState(questions[0])
  const [fail,setFail]=useState(false)
  const [run,setRun]=useState({state:'idle'})
  const [session]=useState(()=>createSession(setRun,transport))
  const trigger=useRef(null), prompt=useRef(null)
  const scope=JSON.stringify([report.title,period,group,report.rows,other])
  const previous=useRef(scope)
  const expected=useRef(null)
  const {busy,props}=agentView(run,entry?'Analytics':'Report')
  const locked=busy||run.state==='waiting'
  useLayoutEffect(()=>()=>session.cancel(),[session])
  useLayoutEffect(()=>{
    if(!active || scope!==previous.current) {
      if(!active || expected.current!==group) session.reset()
      expected.current=null
      previous.current=scope
      if(!active) setOpen(false)
    }
  },[scope,active])
  useLayoutEffect(()=>{
    if(!entry || !active) return
    function visit(){
      if(location.hash==='#assistant') {
        setOpen(true)
        prompt.current?.focus()
      }
    }
    visit()
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[entry,active])
  useLayoutEffect(()=>{ if(open) prompt.current?.focus() },[open])
  function change(value) {
    expected.current=value
    apply(value)
  }
  function close(){
    if(entry && location.hash==='#assistant') history.replaceState(null,'','#workspace')
    session.reset()
    setOpen(false)
    trigger.current?.focus()
  }
  function submit(e) {
    e.preventDefault()
    if(locked) return
    session.start({report,other,period,group,question,fail})
    setFail(false)
    prompt.current.focus()
  }
  function decide(id,approved) {
    session.decide(id,approved,change)
    prompt.current.focus()
  }
  function stop(){session.stop();prompt.current.focus()}
  return <div className="ra-shell">
    <div className="ra-tools">
      <button type="button" className="fj-button" ref={trigger}
        aria-expanded={open} onClick={()=>open?close():setOpen(true)}>{open?'Close assistant':'Ask report assistant'}</button>
      {entry && <small>Standalone examples · <a href="./assistant/react/index.html">React</a> · <a href="./assistant/vue/index.html">Vue</a></small>}
    </div>
    <div className="ra-split" data-open={open}>
      {open && <aside className="ra-panel" aria-label={entry?'Analytics questions':'Report questions'}
        onKeyDown={e=>{
          if(e.key==='Escape'&&!e.nativeEvent.isComposing){
            e.preventDefault()
            locked?stop():close()
          }
        }}>
        <div className="ra-kicker">Simulated assistant · local data</div>
        <form onSubmit={submit}>
          <label>Ask about {report.title}
            <select id={entry?'assistant':undefined} ref={prompt} className="fj-input" value={question} onChange={e=>ask(e.target.value)}>
              {questions.map(q=><option key={q}>{q}</option>)}
            </select>
          </label>
          <div className="ra-tools">
            <button type="submit" className="fj-button" disabled={locked}>Ask</button>
            <label><input type="checkbox" checked={fail} disabled={locked} onChange={e=>setFail(e.target.checked)}/> Simulate error</label>
          </div>
        </form>
        <AgentRun key={run.id} {...props} onStop={stop} onRetry={()=>{session.retry();prompt.current.focus()}}
          onApprove={id=>decide(id,true)} onDeny={id=>decide(id,false)}/>
        {run.state==='waiting' && <button type="button" className="fj-button" data-variant="secondary" onClick={stop}>Stop</button>}
        {run.decision==='approved' && <button type="button" className="fj-button" onClick={()=>{session.undo(change);prompt.current.focus()}}>Undo filter</button>}
        {run.report && <details className="ra-result">
          <summary>Generated report · {run.group}</summary>
          <table><caption>{report.title} · {run.period} · before filtering</caption>
            <thead><tr><th>Group</th><th>Rows</th><th>{report.measures[0]}</th></tr></thead>
            <tbody>{run.report.groups.map(g=><tr key={g.name}><th>{g.name}</th><td>{g.count}</td><td>{g.total.toLocaleString('en-US')}</td></tr>)}</tbody>
          </table>
        </details>}
      </aside>}
      <div className="ra-content">{children}</div>
    </div>
  </div>
}

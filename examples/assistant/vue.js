import {createApp,h,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {FjordAgentRun} from '@caskstack/fjord-vue'
import {agentView,createSession,questions} from './session.mjs'
import {groups,periods,selection} from './sample.mjs'

const button=(text,onClick,attrs={})=>h('button',{class:'fj-button',type:'button',onClick,...attrs},text)
const select=(label,items,value,onChange,el)=>h('label',[label+' ',
  h('select',{class:'fj-input',value,ref:el,onChange:e=>onChange(e.target.value)},items.map(item=>h('option',item)))])
function table(caption,head,rows) {
  return h('table',[h('caption',caption),h('thead',h('tr',head.map(label=>h('th',label)))),
    h('tbody',rows.map(row=>h('tr',row.map((cell,i)=>h(i?'td':'th',String(cell))))) )])
}
createApp({
  setup(){
    const period=ref(periods[0]),group=ref(groups[0]),question=ref(questions[0])
    const open=ref(false),fail=ref(false),prompt=ref(),trigger=ref()
    const run=shallowRef({state:'idle'})
    const session=createSession(value=>{run.value=value})
    onBeforeUnmount(session.cancel)
    function change(field,value){session.reset();field.value=value}
    function apply(value){group.value=value}
    function focus(){nextTick(()=>prompt.value?.focus())}
    function toggle(){
      open.value=!open.value
      if(open.value) focus()
      else {session.reset();trigger.value.focus()}
    }
    function stop(){session.stop();focus()}
    function decide(id,approved){session.decide(id,approved,apply);focus()}
    return ()=>{
      const data=selection(period.value,group.value)
      const {busy,props}=agentView(run.value)
      const locked=busy||props.state==='waiting'
      const result=run.value.report
      function submit(){
        session.start({...data,question:question.value,fail:fail.value})
        fail.value=false
        focus()
      }
      return h('div',{class:'ra-shell'},[
        h('div',{class:'ra-tools'},[
          select('Week',periods,period.value,v=>change(period,v)),
          select('Channel',groups,group.value,v=>change(group,v)),
          button(open.value?'Close assistant':'Ask report assistant',toggle,{ref:trigger,'aria-expanded':open.value}),
        ]),
        h('div',{class:'ra-split','data-open':open.value},[
          open.value&&h('aside',{class:'ra-panel','aria-label':'Report questions',onKeydown:e=>{
            if(e.key==='Escape'&&!e.isComposing){e.preventDefault();locked?stop():toggle()}
          }},[
            h('div',{class:'ra-kicker'},'Simulated assistant · local data'),
            h('form',{onSubmit:e=>{e.preventDefault();if(!locked)submit()}},[
              select('Ask about Campaigns',questions,question.value,v=>{question.value=v},prompt),
              h('div',{class:'ra-tools'},[
                h('button',{type:'submit',class:'fj-button',disabled:locked},'Ask'),
                h('label',[h('input',{type:'checkbox',disabled:locked,checked:fail.value,onChange:e=>{fail.value=e.target.checked}}),' Simulate error']),
              ]),
            ]),
            h(FjordAgentRun,{...props,key:run.value.id,onStop:stop,onRetry:()=>{session.retry();focus()},
              onApprove:id=>decide(id,true),onDeny:id=>decide(id,false)}),
            props.state==='waiting'&&button('Stop',stop),
            run.value.decision==='approved'&&button('Undo filter',()=>{session.undo(apply);focus()}),
            result&&h('details',{class:'ra-result'},[
              h('summary','Generated report · '+run.value.group),
              table('Campaigns · '+period.value+' · before filtering',['Group','Rows','Sent'],
                result.groups.map(g=>[g.name,g.count,g.total.toLocaleString('en-US')])),
            ]),
          ]),
          h('div',{class:'ra-content ra-result'},table(period.value+' · '+group.value,
            ['Campaign','Sent','Clicks'],data.report.rows.map(r=>[r.name,r.amount,r.comparison]))),
        ]),
      ])
    }
  }
}).mount('#app')

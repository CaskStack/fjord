import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession,questions} from '../examples/assistant/session.mjs'
import {selection} from '../examples/assistant/sample.mjs'

const params={...selection('This week','All'),question:questions[0]}
const group={name:'Email',count:3,total:15}
async function* answer(){
  yield {state:'writing',chunk:'Weekly results',result:{records:3}}
  yield {state:'report',groups:[group],suggestion:'Email'}
}

test('the session consumes each approval once and ignores old approvals and duplicate undo',async()=>{
  let latest
  const calls=[],apply=value=>calls.push(value)
  const session=createSession(run=>{latest=run},answer)
  await session.start(params)
  const first=latest.id
  session.decide(first,false,apply)
  session.decide(first,true,apply)
  await session.start(params)
  session.decide(first,true,apply)
  assert.deepEqual(calls,[])
  const id=latest.id
  session.decide(id,true,apply)
  session.decide(id,true,apply)
  session.undo(apply)
  session.undo(apply)
  assert.deepEqual(calls,['Email','All'])
})

test('late chunks from an uncooperative transport cannot replace a retry or changed report',async()=>{
  for(const action of ['stop','reset','cancel']){
    const gate=Promise.withResolvers()
    let first=true,signal,latest
    const session=createSession(run=>{latest=run},async function*(input,token){
      if(first){
        first=false
        signal=token
        await gate.promise
        yield {state:'writing',chunk:'Obsolete'}
        throw Error('late error')
      }
      yield* answer()
    })
    const pending=session.start(params)
    session[action]()
    assert.ok(signal.aborted)
    if(action==='stop') await session.retry()
    const snapshot=latest
    gate.resolve()
    await pending
    assert.equal(latest,snapshot)
    if(action==='stop') assert.equal(latest.state,'waiting')
  }
})

test('an unknown group or a failure after a proposal never grants approval',async()=>{
  for(const suggestion of ['Email','Unknown']){
    let latest
    const session=createSession(run=>{latest=run},async function*(){
      yield {state:'writing',chunk:'Partial'}
      yield {state:'report',groups:[group],suggestion}
      if(suggestion==='Email') throw Error('failed')
    })
    await session.start(params)
    assert.equal(latest.state,'error')
    session.decide(latest.id,true,()=>assert.fail('Unexpected action'))
  }
})

test('invalid transport data fails before rendering or approving and allows retry',async()=>{
  for(const [groups,chunk='Summary',result] of [
    [undefined],[{}],[[]],[[null]],[[group,group]],[[{...group,name:'Unknown'}]],
    [[{...group,count:-1}]],[[{...group,count:1.5}]],[[{...group,total:Infinity}]],
    [[{...group,total:'15'}]],[[group],{}],[[group],' '],[[group],'Summary',1n],
  ]) {
    const states=[]
    const session=createSession(run=>states.push(run),async function*({fail}){
      if(!fail) return yield* answer()
      yield {state:'writing',chunk,result}
      yield {state:'report',suggestion:'Email',groups}
    })
    await session.start({...params,fail:true})
    assert.equal(states.at(-1).state,'error')
    assert.ok(states.every(run=>!run.report))
    session.decide(states.at(-1).id,true,()=>assert.fail('Unexpected approval'))
    await session.retry()
    assert.equal(states.at(-1).state,'waiting')
  }
})

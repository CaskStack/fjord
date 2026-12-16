import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act,createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {SmartForm} from '@caskstack/fjord-workspace'

const email = {name:'email',label:'Email',required:true,type:'email',description:'Enter an address.'}
const step = (...fields)=>({title:'Profile',fields})

test('fields have stable labels, hints and unique names',()=>{
  const props={label:'Contact',steps:[step(email)],onSubmit:()=>{}}
  const html = JSDOM.fragment(renderToStaticMarkup(h(SmartForm,props)))
  const input=html.querySelector('input')
  assert.equal(input.labels[0].htmlFor,input.id)
  assert.equal(input.getAttribute('aria-describedby'),input.id+'-hint')
  assert.throws(()=>renderToStaticMarkup(h(SmartForm,{...props,steps:[step(email,email)]})),/unique/)
})

async function fixture(props, run) {
  const {window}=new JSDOM('<div></div>')
  globalThis.window=window
  globalThis.document=window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT=true
  const {createRoot}=await import('react-dom/client')
  const root=createRoot(document.querySelector('div'))
  const get=selector=>document.querySelector(selector)
  const submit=()=>act(async()=>{get('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))})
  const type=(name,value)=>act(async()=>{
    const el=get('[name='+name+']')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(el,value)
    el.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  try {
    await act(async()=>root.render(h(SmartForm,{label:'Signup',...props})))
    await run({get,submit,type})
  } finally {
    await act(()=>root.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('correcting input aborts pending checks and ignores stale responses',async()=>{
  let release,signal,calls=0
  await fixture({steps:[step({...email,validate:(_,__,s)=>{
    signal=s
    return new Promise(resolve=>{release=resolve})
  }})],initialValues:{email:'first@example.com'},onSubmit:()=>{calls++}},async({get,submit,type})=>{
    await submit()
    assert.equal(get('button').disabled,true)
    await type('email','new@example.com')
    assert.equal(signal.aborted,true)
    await act(async()=>release('Taken'))
    assert.equal(get('[role=alert]'),null)
    assert.equal(calls,0)
    await submit()
    await act(async()=>release())
    assert.equal(calls,1)
  })
})

test('submit errors return to the earlier step, hidden data stays private and duplicate requests are suppressed',async()=>{
  const requests=[]
  let done
  await fixture({steps:[step(email),step({name:'secret',label:'Hidden',required:true,when:()=>false})],
    initialValues:{email:'me@example.com',secret:'omit'},
    onSubmit:values=>{requests.push(values);return new Promise(resolve=>{done=resolve})}},async({get,submit})=>{
    await submit()
    assert.equal(document.activeElement,get('[role=heading]'))
    await submit()
    await submit()
    assert.deepEqual(requests,[{email:'me@example.com'}])
    await act(async()=>done({email:'Already a member'}))
    assert.equal(document.activeElement,get('[role=alert]'))
    assert.equal(get('input').getAttribute('aria-invalid'),'true')
    await act(()=>get('[role=alert] button').click())
    assert.equal(document.activeElement,get('input'))
  })
})

test('validation and submission exceptions produce safe recoverable messages',async()=>{
  let fail=true
  await fixture({steps:[step({...email,validate:()=>{if(fail)throw Error('private')}})],
    initialValues:{email:'test@example.com'},onSubmit:async()=>{throw Error('private')}},async({get,submit})=>{
    await submit()
    assert.match(get('[role=alert]').textContent,/Could not validate/)
    fail=false
    await submit()
    assert.match(get('[role=alert]').textContent,/Could not submit/)
    assert.doesNotMatch(get('form').textContent,/private/)
    assert.equal(get('[type=submit]').disabled,false)
  })
})

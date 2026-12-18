import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

async function mountAgent(page,{attrs='',...options}={}) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {AgentRun} from './packages/react/src/index.tsx'
      const first=[
        {type:'user',id:'u',text:'Email the June summary to the club.'},
        {type:'reasoning',id:'r',text:'Find June orders first.',streaming:true},
      ]
      function App(){
        const [run,setRun]=useState({state:'thinking',parts:first})
        window.setRun=next=>setRun(now=>({...now,...next}))
        window.calls=[]
        const answer=(id,state)=>setRun(now=>({state:'done',parts:now.parts.map(part=>part.id===id?{...part,state}:part)}))
        return <AgentRun label="Research agent" usage={{used:168000,limit:200000}} {...run}
          onApprove={id=>answer(id,'approved')} onDeny={id=>answer(id,'denied')}
          onStop={()=>setRun(now=>({...now,state:'stopped'}))} onRetry={()=>setRun(now=>({...now,state:'thinking'}))}/>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })
  await page.setViewportSize({width:320,height:720})
  if (options.reducedMotion) await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html '+(options.root||'')+'><link rel="stylesheet" href="/packages/css/style.css"><main '+attrs+'></main>')
  await page.addScriptTag({content:outputFiles[0].text})
}
const tool={type:'tool',id:'t',name:'search_orders',state:'running',summary:'June 2026',input:{month:'2026-06'}}
const approval={type:'approval',id:'a',title:'Send this email?',tool:'send_email',input:{to:'club@example.com'}}
const set=(page,next)=>page.evaluate(next=>window.setRun(next),next)

test('a run streams reasoning, a tool call and text, then waits for a keyboard approval',async ({page})=>{
  await mountAgent(page)
  const run = page.getByRole('region',{name:'Research agent'})
  const status = run.locator('header .fj-agent-status > span').nth(1)
  await expect(status).toHaveText('Thinking')
  await expect(status).toHaveCSS('animation-name','fj-shimmer')
  const reasoning = run.locator('.fj-reasoning')
  await expect(reasoning).toHaveAttribute('open','')
  const parts = await page.evaluate(()=>[
    {type:'user',id:'u',text:'Email the June summary to the club.'},
    {type:'reasoning',id:'r',text:'Find June orders first.',seconds:3},
  ])
  await set(page,{state:'calling',parts:[...parts,tool]})
  await expect(reasoning).not.toHaveAttribute('open')
  await expect(reasoning.locator('summary')).toHaveText('Thought for 3 seconds')
  const call = run.locator('.fj-tool')
  await expect(call.locator('svg')).toHaveCSS('animation-name','fj-spin')
  await set(page,{state:'writing',parts:[...parts,{...tool,state:'done',output:{orders:412}},{type:'text',id:'m',text:'June had',streaming:true}]})
  await expect(run.locator('.fj-stream')).toHaveText('June had')
  await set(page,{parts:[...parts,{...tool,state:'done',output:{orders:412}},{type:'text',id:'m',text:'June had 412 orders.',streaming:true}]})
  await expect(run.locator('.fj-stream span')).toHaveText(['June had',' 412 orders.'])
  await expect(run.locator('.fj-stream span').nth(1)).toHaveCSS('animation-name','fj-agent-in')
  await call.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(call.locator('pre').nth(1)).toHaveText('{ "orders": 412 }')
  await set(page,{state:'waiting',parts:[...parts,{...tool,state:'done'},{type:'text',id:'m',text:'June had 412 orders.'},approval]})
  await expect(run.getByRole('button',{name:'Stop'})).toHaveCount(0)
  const group = run.getByRole('group',{name:'Send this email?'})
  await expect(group).toBeInViewport()
  await group.getByRole('button',{name:'Approve'}).press('Enter')
  await expect(group.getByRole('status')).toHaveText('Approved')
  await expect(status).toHaveText('Done')
  await expect(run.getByRole('meter',{name:'Context'})).toHaveAttribute('aria-valuetext','84%, 168K of 200K tokens')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('the log follows new output until the reader scrolls up, and Escape stops the run',async ({page})=>{
  await mountAgent(page)
  const run = page.getByRole('region',{name:'Research agent'})
  const log = run.getByRole('log')
  const many = n=>Array.from({length:n},(_,i)=>({type:'text',id:'m'+i,text:'Paragraph '+i+' of the reply, long enough to wrap on a phone.'}))
  await set(page,{state:'writing',parts:many(14)})
  const atEnd = ()=>log.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<2)
  await expect.poll(atEnd).toBe(true)
  // A layout clamp is not a reader's scroll: replacing every part still follows the end.
  await set(page,{parts:many(15).reverse()})
  await expect.poll(atEnd).toBe(true)
  await log.hover()
  await page.mouse.wheel(0,-2000)
  await expect.poll(()=>log.evaluate(el=>el.scrollTop)).toBe(0)
  await set(page,{parts:many(16)})
  await expect(log.locator('[data-part]')).toHaveCount(16)
  expect(await log.evaluate(el=>el.scrollTop)).toBe(0)
  await page.mouse.wheel(0,5000)
  await expect.poll(atEnd).toBe(true)
  await set(page,{parts:[...many(18),tool]})
  await expect.poll(atEnd).toBe(true)
  await run.locator('.fj-tool summary').click()
  await expect(run.locator('.fj-tool pre')).toBeVisible()
  await expect.poll(atEnd).toBe(true)
  await log.focus()
  await page.keyboard.press('Escape')
  await expect(run.locator('.fj-agent-retry')).toContainText('You stopped this run.')
  await run.getByRole('button',{name:'Retry'}).press('Enter')
  await expect(run.getByRole('button',{name:'Stop'})).toBeVisible()
})

for (const [name,options] of [['the system preference',{reducedMotion:true}],['data-fjord-motion',{attrs:'data-fjord-motion="reduced"'}],
  ['data-fjord-motion on html',{root:'data-fjord-motion="none"'}]]) {
  test('reduced motion through '+name+' removes shimmer, spin and entrances',async ({page})=>{
    await mountAgent(page,options)
    const run = page.getByRole('region',{name:'Research agent'})
    await set(page,{state:'calling',parts:[tool,{type:'text',id:'m',text:'June',streaming:true}]})
    await expect(run.locator('.fj-stream')).toHaveText('June')
    await set(page,{parts:[tool,{type:'text',id:'m',text:'June had',streaming:true}]})
    for (const target of ['header .fj-agent-status > span >> nth=1','.fj-tool svg','.fj-stream span >> nth=1','[data-part=tool]']) {
      await expect(run.locator(target)).toHaveCSS('animation-name','none')
    }
    await expect(run.locator('header .fj-agent-status > span').nth(1)).toHaveText('Using a tool')
  })
}

test('a glass run stays legible under forced contrast preferences',async ({page})=>{
  await mountAgent(page,{attrs:'data-fjord-background="aurora" data-fjord-material="glass"'})
  const run = page.getByRole('region',{name:'Research agent'})
  await set(page,{state:'waiting',parts:[tool,approval]})
  await expect(run).toHaveCSS('backdrop-filter',/blur/)
  await page.emulateMedia({contrast:'more'})
  await expect(run).toHaveCSS('backdrop-filter','none')
  await expect(run.getByRole('group',{name:'Send this email?'})).toHaveCSS('backdrop-filter','none')
})

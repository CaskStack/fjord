import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

const ease='cubic-bezier(0.23, 1, 0.32, 1)'
const quiet=[['system',{reducedMotion:true}],['none',{attrs:'data-fjord-motion="none"'}],['reduced',{attrs:'data-fjord-motion="reduced"'}],
  ['none on html',{root:'data-fjord-motion="none"'}],['reduced on html',{root:'data-fjord-motion="reduced"'}]]

async function mount(page,{attrs='',root='',reducedMotion=false}={}) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {NotificationCenter,KanbanBoard,DashboardBuilder,GlassToast,Alert} from './packages/react/src/index.tsx'
      const columns=[{id:'todo',title:'To do'},{id:'done',title:'Done'}]
      const widgets=['One','Two','Three'].map(title=>({id:title.toLowerCase(),title,content:<p>{title} body</p>}))
      function App(){
        const [cards,setCards]=useState([{id:'a',title:'Alpha',columnId:'todo'},{id:'b',title:'Beta',columnId:'todo'},{id:'c',title:'Gamma',columnId:'done'}])
        const [notes,setNotes]=useState([{id:'1',title:'First'},{id:'2',title:'Second'},{id:'3',title:'Third'}])
        const [toast,setToast]=useState(true)
        const [alert,setAlert]=useState(true)
        window.log=window.log||[]
        window.app={hideAlert(){setAlert(false)},cards:()=>cards,notes:()=>notes}
        return <>
          <Alert tone="danger" hidden={!alert}>Sync failed</Alert>
          <NotificationCenter label="Inbox" items={notes} onChange={next=>{window.log.push('notes:'+next.map(n=>n.id+(n.read?'r':'')).join(','));setNotes(next)}} />
          <KanbanBoard label="Board" columns={columns} cards={cards} onChange={next=>{window.log.push('cards');setCards(next)}} />
          <DashboardBuilder label="Report" widgets={widgets} />
          {toast && <GlassToast message="Saved" onDismiss={()=>{window.log.push('toast');setToast(false)}} />}
        </>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })
  await page.setViewportSize({width:900,height:1400})
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html '+root+'><link rel="stylesheet" href="/packages/css/style.css"><main '+attrs+'></main>')
  await page.evaluate(()=>{
    window.transitions=0
    const start=document.startViewTransition
    if (start) document.startViewTransition=function(...args){ window.transitions++; return start.apply(this,args) }
  })
  await page.addScriptTag({content:outputFiles[0].text})
  await expect(page.locator('.fj-kanban')).toBeVisible()
  await page.waitForFunction(()=>!document.getAnimations().some(a=>a.transitionProperty))
}

async function slow(page,rate=.1) {
  const session = await page.context().newCDPSession(page)
  await session.send('Animation.enable')
  await session.send('Animation.setPlaybackRate',{playbackRate:rate})
  return ()=>session.send('Animation.setPlaybackRate',{playbackRate:1})
}

const order = page=>page.evaluate(()=>[...document.querySelectorAll('.fj-kanban section')].map(lane=>[...lane.querySelectorAll('li[data-card]')].map(li=>li.dataset.card).join('')).join('|'))

test('a dismissed toast fades and slides out, then leaves',async ({page})=>{
  await mount(page)
  const restore = await slow(page)
  const toast = page.locator('.fj-glass-toast')
  await toast.getByRole('button',{name:'Dismiss notification'}).click()
  const runs = await toast.evaluate(el=>el.getAnimations().filter(a=>a.transitionProperty)
    .map(a=>[a.transitionProperty,a.effect.getTiming().duration,a.effect.getTiming().easing]))
  expect(runs.map(run=>run[0]).sort()).toEqual(['opacity','translate'])
  for (const [,duration,easing] of runs) {
    expect(duration).toBeLessThan(300)
    expect(easing).toBe(ease)
  }
  // Still there and still announcing its message while it fades.
  expect(await page.evaluate(()=>window.log)).toEqual([])
  await expect(toast.getByRole('status')).toHaveText('Saved')
  await restore()
  await expect(toast).toHaveCount(0)
  expect(await page.evaluate(()=>window.log)).toEqual(['toast'])
})

test('dismissed notifications fade out, keep focus on the toolbar and both quick dismissals land',async ({page})=>{
  await mount(page)
  const restore = await slow(page)
  await page.getByRole('button',{name:'Dismiss First'}).click()
  await expect(page.getByRole('button',{name:'Unread only'})).toBeFocused()
  const first = page.locator('.fj-notifications li[data-id="1"]')
  expect(await first.evaluate(el=>[el.inert,el.hasAttribute('data-fj-leaving'),el.getAnimations().map(a=>a.transitionProperty).sort()]))
    .toEqual([true,true,['opacity','translate']])
  await page.getByRole('button',{name:'Dismiss Second'}).click()
  // Clicking the leaving row again is ignored.
  await first.evaluate(el=>el.querySelector('[aria-label="Dismiss First"]').click())
  await restore()
  await expect(page.locator('.fj-notifications li')).toHaveCount(1)
  expect(await page.evaluate(()=>window.app.notes().map(n=>n.id))).toEqual(['3'])
  await expect(page.locator('.fj-notifications [role=status]')).toHaveText('1 unread')

  // In the unread filter, marking read removes the row the same way.
  await page.getByRole('button',{name:'Unread only'}).click()
  await page.getByRole('button',{name:'Mark read · Third'}).click()
  await expect(page.locator('.fj-notifications > p')).toHaveText('No unread notifications')
  await expect(page.getByRole('button',{name:'Unread only'})).toBeFocused()
})

test('an alert hidden in place fades out and then stops taking space',async ({page})=>{
  await mount(page)
  const restore = await slow(page)
  const alert = page.locator('.fj-alert')
  await page.evaluate(()=>window.app.hideAlert())
  await expect.poll(()=>alert.evaluate(el=>el.getAnimations().map(a=>a.transitionProperty).sort())).toEqual(['display','opacity','translate'])
  expect(await alert.evaluate(el=>getComputedStyle(el).display)).toBe('block')
  await restore()
  await expect(alert).toHaveCSS('display','none')
})

test('kanban and dashboard moves slide with a view transition and keep keyboard focus and announcements',async ({page})=>{
  await mount(page)
  expect(await page.evaluate(()=>typeof document.startViewTransition)).toBe('function')
  await page.getByRole('button',{name:'Move Beta up'}).click()
  await expect.poll(()=>order(page)).toBe('ba|c')
  await expect(page.getByRole('combobox',{name:'Move Beta to'})).toBeFocused()
  await expect(page.locator('.fj-kanban-status')).toHaveText('Beta moved to To do, position 1 of 2.')
  expect(await page.evaluate(()=>window.transitions)).toBe(1)

  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-fj-reordering'))
  expect(await page.locator('.fj-kanban li').evaluateAll(items=>items.map(li=>li.style.viewTransitionName))).toEqual(['','',''])

  // Moving across columns with the column menu.
  await page.getByRole('combobox',{name:'Move Alpha to'}).selectOption('done')
  await expect.poll(()=>order(page)).toBe('b|ca')
  await expect(page.locator('.fj-kanban-status')).toHaveText('Alpha moved to Done, position 2 of 2.')

  // Drag still reorders.
  await page.locator('li[data-card=a]').dragTo(page.locator('li[data-card=c]'),{targetPosition:{x:10,y:2}})
  await expect.poll(()=>order(page)).toBe('b|ac')

  // A second move made while the first still slides lands too. Cards that are
  // sliding are drawn by the transition, so the second press is a programmatic click.
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-fj-reordering'))
  const restore = await slow(page)
  await page.getByRole('button',{name:'Move Gamma up'}).click()
  await expect.poll(()=>order(page)).toBe('b|ca')
  expect(await page.evaluate(()=>document.documentElement.hasAttribute('data-fj-reordering'))).toBe(true)
  // The rest of the page still takes pointer clicks during the slide.
  await page.getByRole('button',{name:'Unread only'}).click()
  await expect(page.getByRole('button',{name:'Unread only'})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('button',{name:'Move Alpha up'}).dispatchEvent('click')
  await expect.poll(()=>order(page)).toBe('b|ac')
  expect(await page.evaluate(()=>window.log.filter(entry=>entry==='cards').length)).toBe(5)
  await restore()
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-fj-reordering'))

  // The transition only names the moved list's items and the page is not captured.
  await slow(page)
  await page.getByRole('button',{name:'Customize'}).click()
  await page.getByRole('button',{name:'Move Two earlier'}).click()
  await page.waitForFunction(()=>document.getAnimations().some(a=>a.effect.pseudoElement?.startsWith('::view-transition-group')))
  const pseudo = await page.evaluate(()=>document.getAnimations().filter(a=>a.effect.pseudoElement?.startsWith('::view-transition'))
    .map(a=>{
      const name=a.effect.pseudoElement
      return [name,a.effect.getTiming().duration,getComputedStyle(document.documentElement,name).animationTimingFunction]
    }))
  const groups = pseudo.filter(([name])=>name.startsWith('::view-transition-group'))
  expect(groups.length).toBeGreaterThanOrEqual(2)
  expect(groups.every(([name])=>/fj-reorder-/.test(name))).toBe(true)
  for (const [,duration,easing] of groups) {
    expect(duration).toBeLessThan(300)
    expect(easing).toBe(ease)
  }
  // The rest of the page is not captured, so nothing named root animates.
  expect(pseudo.filter(([name])=>name.includes('(root)'))).toEqual([])
  // Pointers pass through the transition to the page.
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement,'::view-transition').pointerEvents)).toBe('none')
  await restore()
  await expect.poll(()=>page.locator('[data-widget]').evaluateAll(items=>items.map(el=>el.dataset.widget).join(''))).toBe('twoonethree')
  await expect(page.getByRole('button',{name:'Move Two later'})).toBeFocused()
})

for (const [name,options] of quiet) {
  test('exits and reorders are instant under the '+name+' reduced motion setting',async ({page})=>{
    await mount(page,options)
    const removed = await page.evaluate(()=>{
      document.querySelector('[aria-label="Dismiss notification"]').click()
      document.querySelector('[aria-label="Dismiss First"]').click()
      return [document.querySelectorAll('.fj-glass-toast').length,window.log.slice()]
    })
    // The removal is requested in the same task as the click.
    expect(removed[1]).toEqual(['toast','notes:2,3'])
    await expect(page.locator('.fj-glass-toast')).toHaveCount(0)
    await expect(page.locator('.fj-notifications li')).toHaveCount(2)
    await page.getByRole('button',{name:'Move Beta up'}).click()
    await expect.poll(()=>order(page)).toBe('ba|c')
    await expect(page.getByRole('combobox',{name:'Move Beta to'})).toBeFocused()
    await page.evaluate(()=>window.app.hideAlert())
    await expect(page.locator('.fj-alert')).toHaveCSS('display','none')
    expect(await page.evaluate(()=>[window.transitions,document.getAnimations().length])).toEqual([0,0])
  })
}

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
      import {Dialog,Drawer,Popover,Menu,CommandPalette,Accordion,Collapsible,Tabs,Switch,Alert,Skeleton,Progress,
        NotificationCenter,KanbanBoard,GlassToast,TextField} from './packages/react/src/index.tsx'
      const panels=[{label:'Shipping',content:<p>Two days. <a href="#rates">Rates</a></p>},{label:'Returns',content:<p>Thirty days.</p>}]
      const tabs=[{label:'Overview',content:'Overview pane'},{label:'A much longer tab',content:'Activity pane'},{label:'Files',content:'Files pane'}]
      function App(){
        const [value,setValue]=useState(20)
        const [failed,setFailed]=useState(false)
        const [loading,setLoading]=useState(true)
        const [cards,setCards]=useState([{id:'a',title:'Alpha',columnId:'todo'}])
        const [notes,setNotes]=useState([{id:'1',title:'First'}])
        window.app={setValue,finish(){
          setFailed(true)
          setLoading(false)
          setCards(now=>[...now,{id:'b',title:'Beta',columnId:'todo'}])
          setNotes(now=>[{id:'2',title:'Second'},...now])
        }}
        return <>
          <Dialog trigger="Open dialog" title="Rename"><p>Dialog body</p></Dialog>
          <Drawer trigger="Open drawer" title="Filters"><p>Drawer body</p></Drawer>
          <Popover trigger="Help">Popover text</Popover>
          <Menu label="More"><a href="#one">One</a><button type="button">Two</button></Menu>
          <CommandPalette items={[{id:'home',label:'Go home',onSelect(){}}]} />
          <Accordion items={panels} />
          <Collapsible label="Details"><p>Hidden details</p></Collapsible>
          <Tabs items={tabs} />
          <Switch label="Alerts" />
          <button type="button" className="fj-button" id="press">Save</button>
          {failed && <Alert tone="danger">Sync failed</Alert>}
          <TextField label="Email" error={failed ? 'Enter an email' : undefined} />
          <div aria-busy={loading}>{loading ? <Skeleton/> : <p data-fj-enter="">Loaded</p>}</div>
          <Progress label="Sync" value={value} />
          <NotificationCenter label="Inbox" items={notes} onChange={setNotes} />
          <KanbanBoard label="Board" columns={[{id:'todo',title:'To do'}]} cards={cards} onChange={setCards} />
          {failed && <GlassToast message="Saved" onDismiss={()=>{}} />}
        </>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })
  await page.setViewportSize({width:360,height:800})
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html '+root+'><link rel="stylesheet" href="/packages/css/style.css"><main '+attrs+'></main>')
  await page.addScriptTag({content:outputFiles[0].text})
  await expect(page.locator('.fj-kanban')).toBeVisible()
  // Let the first render's own entrances finish before a test observes a change.
  await page.waitForFunction(()=>!document.getAnimations().some(a=>a.transitionProperty))
}

// Slow every animation so a sample reliably lands inside it. Returns the way back.
async function slow(page,rate=.1) {
  const session = await page.context().newCDPSession(page)
  await session.send('Animation.enable')
  await session.send('Animation.setPlaybackRate',{playbackRate:rate})
  return ()=>session.send('Animation.setPlaybackRate',{playbackRate:1})
}
const entrances=['.fj-alert','.fj-field > [role=alert]','.fj-glass-toast','.fj-notifications li','.fj-kanban li[data-card=b]','[data-fj-enter]']
// React commits and the browser starts transitions within two frames.
const afterFinish=(page,read)=>page.evaluate(async ([read,entrances])=>{
  window.app.finish()
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  return entrances.map(new Function('selector','return ('+read+')(document.querySelector(selector))'))
},[read.toString(),entrances])
const filled=async page=>{
  const shot=(await page.getByRole('progressbar',{name:'Sync'}).screenshot()).toString('base64')
  return page.evaluate(async shot=>{
    const image=new Image()
    image.src='data:image/png;base64,'+shot
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    const row=ctx.getImageData(0,image.height>>1,image.width,1).data
    let count=0
    for (let x=0;x<image.width;x++) if (row[x*4]===row[8] && row[x*4+1]===row[9] && row[x*4+2]===row[10]) count++
    return count/image.width
  },shot)
}

test('alerts, field errors, toasts, new list items and revealed content ease in and settle',async ({page})=>{
  await mount(page)
  const runs = await afterFinish(page,el=>el.getAnimations().map(a=>[a.transitionProperty,a.effect.getTiming().duration,a.effect.getTiming().easing]))
  for (const [i,run] of runs.entries()) {
    expect(run.map(a=>a[0]).sort(),entrances[i]).toEqual(['opacity','translate'])
    for (const [,duration,easing] of run) {
      expect(duration).toBeLessThan(300)
      expect(easing).toBe(ease)
    }
  }
  for (const selector of entrances) {
    await expect(page.locator(selector).first()).toHaveCSS('opacity','1')
    await expect(page.locator(selector).first()).toHaveCSS('translate','none')
  }
  await expect(page.locator('.fj-kanban li[data-card=a]')).toHaveCSS('opacity','1')
})

test('accordion and collapsible panels grow to their height and close without a stray tab stop',async ({page})=>{
  await mount(page)
  const restore = await slow(page)
  const size = name=>page.evaluate(name=>{
    const details=[...document.querySelectorAll('.fj-accordion > details,.fj-collapsible')].find(el=>el.firstElementChild.textContent===name)
    return [parseFloat(getComputedStyle(details,'::details-content').blockSize),details.lastElementChild.offsetHeight]
  },name)
  for (const name of ['Shipping','Details']) {
    await page.locator('summary',{hasText:name}).click()
    const [during,full] = await size(name)
    expect(during).toBeLessThan(full)
    expect(full).toBeGreaterThan(30)
    await restore()
    await expect.poll(async ()=>(await size(name))[0]).toBe(full)
    await slow(page)
  }
  const shipping = page.locator('summary',{hasText:'Shipping'})
  await shipping.click()
  await expect(shipping.locator('..')).not.toHaveAttribute('open')
  // The panel is still collapsing, yet Tab skips its link.
  expect((await size('Shipping'))[0]).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(page.locator('summary',{hasText:'Returns'})).toBeFocused()
  await restore()
  const content = shipping.locator('..').locator('> div')
  await expect.poll(()=>shipping.evaluate(el=>getComputedStyle(el.parentElement,'::details-content').contentVisibility)).toBe('hidden')
  await expect(content).toHaveCSS('interactivity','auto')
})

test('an open panel clips only while it grows, so a menu inside it can be reached',async ({page})=>{
  await mount(page)
  await page.locator('main').evaluate(el=>el.insertAdjacentHTML('afterbegin',`<div class="fj-accordion" id="nest"><details><summary>Section</summary>
    <div><details class="fj-menu" open><summary>Actions</summary><div><a href="#a">Alpha</a><a href="#b">Beta</a><a href="#c">Gamma</a></div></details></div>
  </details></div>`))
  const section = page.locator('#nest > details')
  const overflow = ()=>section.evaluate(el=>getComputedStyle(el,'::details-content').overflow)
  expect(await overflow()).toBe('clip')
  const restore = await slow(page)
  await section.locator('> summary').click()
  expect(await overflow()).toBe('clip')
  await restore()
  await expect.poll(overflow).toBe('visible')
  const hits = await section.evaluate(el=>{
    const bottom=el.getBoundingClientRect().bottom
    return [...el.querySelectorAll('a')].map(a=>{
      const {x,y,width,height}=a.getBoundingClientRect()
      return [document.elementFromPoint(x+width/2,y+height/2)===a,y+height>bottom]
    })
  })
  expect(hits.map(hit=>hit[0])).toEqual([true,true,true])
  // The last link lies below the panel, where it used to be cut off.
  expect(hits[2][1]).toBe(true)
  await slow(page)
  await section.locator('> summary').click()
  expect(await overflow()).toBe('clip')
  await restore()
})

test('one underline follows the selected tab and the new panel fades in',async ({page})=>{
  await mount(page)
  const list = page.getByRole('tablist')
  const line = ()=>list.evaluate(el=>{
    const style=getComputedStyle(el,'::before')
    const tab=el.querySelector('[aria-selected=true]')
    return {left:parseFloat(style.left),width:parseFloat(style.width),tab:[tab.offsetLeft,tab.offsetWidth],
      border:getComputedStyle(tab).borderBlockEndColor,
      runs:el.getAnimations({subtree:true}).filter(a=>a.effect.pseudoElement==='::before').map(a=>a.transitionProperty).sort()}
  })
  const restore = await slow(page)
  await page.getByRole('tab',{name:'Files'}).click()
  const moving = await line()
  expect(moving.runs).toEqual(['left','width'])
  expect(moving.left).toBeLessThan(moving.tab[0])
  expect(moving.border).toBe('rgba(0, 0, 0, 0)')
  await expect(page.getByRole('tabpanel')).toHaveText('Files pane')
  expect(await page.getByRole('tabpanel').evaluate(el=>el.getAnimations().map(a=>a.transitionProperty))).toContain('opacity')
  await restore()
  await expect.poll(async ()=>(await line()).runs).toEqual([])
  const rest = await line()
  expect(rest.left).toBeCloseTo(rest.tab[0],0)
  expect(rest.width).toBeCloseTo(rest.tab[1],0)
  await expect(page.getByRole('tabpanel')).toHaveCSS('opacity','1')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('tab',{name:'A much longer tab'})).toBeFocused()
  await expect(page.getByRole('tabpanel')).toHaveText('Activity pane')

  // Glass tabs keep their own travelling thumb.
  await page.locator('main').evaluate(el=>{ el.dataset.fjordMaterial='glass' })
  expect(await list.evaluate(el=>getComputedStyle(el,'::before').content)).toBe('none')
})

test('switch, button press and progress value changes are eased',async ({page})=>{
  await mount(page)
  const toggle = page.getByRole('switch',{name:'Alerts'})
  const knob = ()=>toggle.evaluate(el=>new DOMMatrix(getComputedStyle(el,'::before').transform).e)
  expect(await knob()).toBe(0)
  const restore = await slow(page)
  await toggle.click()
  expect(await toggle.evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.transitionProperty+(a.effect.pseudoElement||'')).sort()))
    .toEqual(['background-color','transform::before'])
  expect(await knob()).toBeLessThan(20)
  await restore()
  await expect.poll(knob).toBe(20)
  await expect(toggle).toBeChecked()
  const box = await toggle.boundingBox()
  expect(await toggle.evaluate(el=>parseFloat(getComputedStyle(el,'::before').width))+20).toBeLessThan(box.width)

  const button = page.locator('#press')
  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveCSS('transform','matrix(0.97, 0, 0, 0.97, 0, 0)')
  await page.mouse.up()
  await expect(button).toHaveCSS('transform','none')
  await expect(button).toHaveCSS('transition-duration','0.2s')

  expect(await filled(page)).toBeCloseTo(.2,1)
  await slow(page,.03)
  await page.evaluate(()=>window.app.setValue(80))
  const during = await filled(page)
  expect(during).toBeGreaterThan(.21)
  expect(during).toBeLessThan(.78)
  await restore()
  await expect.poll(()=>filled(page)).toBeCloseTo(.8,1)
})

test('the tempo follows the motion setting up to the ceiling and keeps one curve',async ({page})=>{
  await mount(page,{attrs:'data-fjord-motion="spring"'})
  const button = page.locator('#press')
  await expect(button).toHaveCSS('transition-duration','0.28s')
  await expect(button).toHaveCSS('transition-timing-function',ease)
})

for (const [name,options] of quiet) {
  test('every transition is off under the '+name+' reduced motion setting',async ({page})=>{
    await mount(page,options)
    expect((await afterFinish(page,el=>el.getAnimations().length+' '+getComputedStyle(el).opacity+' '+getComputedStyle(el).translate)))
      .toEqual(entrances.map(()=>'0 1 none'))
    for (const selector of entrances.filter(item=>item!=='.fj-glass-toast')) {
      await expect(page.locator(selector).first()).toHaveCSS('transition-duration','0s')
    }

    const state = await page.evaluate(()=>{
      const details=document.querySelector('.fj-accordion > details')
      const panel=()=>getComputedStyle(details,'::details-content')
      details.open=true
      const open=[panel().blockSize===details.lastElementChild.offsetHeight+'px',panel().transitionProperty]
      details.open=false
      const list=document.querySelector('[role=tablist]')
      list.children[2].click()
      const toggle=document.querySelector('[role=switch]')
      toggle.click()
      return {open,closed:[panel().contentVisibility,getComputedStyle(details.lastElementChild).animationName],
        line:getComputedStyle(list,'::before').content,position:getComputedStyle(list).position,
        knob:[getComputedStyle(toggle,'::before').transform,getComputedStyle(toggle,'::before').transitionDuration],
        moving:[details,list,toggle].flatMap(el=>el.getAnimations({subtree:true})).map(a=>a.transitionProperty||a.animationName)
          .filter(property=>property!=='background-color')}
    })
    expect(state.open).toEqual([true,'all'])
    expect(state.closed).toEqual(['hidden','none'])
    expect(state.line).toBe('none')
    expect(state.position).toBe('static')
    expect(state.knob).toEqual(['matrix(1, 0, 0, 1, 20, 0)','0s'])
    expect(state.moving).toEqual([])
    const selected = page.getByRole('tab',{name:'Files'})
    await expect(selected).toHaveCSS('border-block-end-color',await selected.evaluate(el=>getComputedStyle(el).color))
    await expect(page.getByRole('tabpanel')).toHaveCSS('opacity','1')

    const button = page.locator('#press')
    await button.hover()
    await page.mouse.down()
    expect(await button.evaluate(el=>[getComputedStyle(el).transform,el.getAnimations().length])).toEqual(['none',0])
    await page.mouse.up()

    await page.evaluate(()=>window.app.setValue(80))
    expect(await filled(page)).toBeCloseTo(.8,1)

    const drawer = page.locator('dialog.fj-drawer')
    await page.getByRole('button',{name:'Open drawer'}).click()
    expect(await drawer.evaluate(el=>[el.open,el.getAnimations({subtree:true}).length])).toEqual([true,0])
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCSS('display','none')
  })
}

test('resting layout is the same with motion on and off',async ({page})=>{
  const layout = async options=>{
    await mount(page,options)
    await page.locator('summary',{hasText:'Shipping'}).click()
    await page.getByRole('tab',{name:'Files'}).click()
    await page.getByRole('switch').click()
    await page.evaluate(()=>{ window.app.finish(); window.app.setValue(80) })
    await page.locator('.fj-glass-toast').waitFor()
    await page.waitForFunction(()=>!document.getAnimations().some(a=>a.transitionProperty))
    await expect.poll(()=>page.locator('.fj-accordion > details').first().evaluate(el=>getComputedStyle(el,'::details-content').blockSize)).not.toMatch(/^\d*\.\d/)
    return page.evaluate(()=>[...document.querySelectorAll('main > *, [role=tab], [role=tabpanel]:not([hidden]), .fj-accordion > details, li')].map(el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      return width ? [el.localName,x,y+scrollY,width,height].join(' ') : ''
    }).filter(Boolean))
  }
  const moving = await layout()
  expect(moving.length).toBeGreaterThan(20)
  expect(await layout({attrs:'data-fjord-motion="none"'})).toEqual(moving)
})

for (const material of ['default','solid']) {
  test('overlays take focus, dismiss and return focus at once on the '+material+' material',async ({page})=>{
    await mount(page,material==='solid' ? {attrs:'data-fjord-material="solid"'} : {})
    const focused = ()=>page.evaluate(()=>document.activeElement.textContent || document.activeElement.getAttribute('aria-label'))
    for (const [trigger,title] of [['Open dialog','Rename'],['Open drawer','Filters']]) {
      const opener = page.getByRole('button',{name:trigger})
      // Focus moves in the same task as the click, before any frame of motion.
      expect(await opener.evaluate(el=>{ el.focus(); el.click(); return document.activeElement.textContent })).toBe('Close')
      const dialog = page.locator('dialog',{has:page.locator('h2',{hasText:title})})
      const runs = await dialog.evaluate(el=>el.getAnimations().map(a=>a.id || a.transitionProperty))
      // The glass flight still owns these surfaces. Solid surfaces stay still.
      expect(runs).toEqual(material==='solid' ? [] : ['fj-surface'])
      await page.keyboard.press('Escape')
      expect(await dialog.evaluate(el=>[el.open,document.activeElement.textContent])).toEqual([false,trigger])
      await expect(dialog).toHaveCSS('display','none')
      await opener.click()
      await dialog.getByRole('button',{name:'Close'}).click()
      expect(await focused()).toBe(trigger)
    }

    const help = page.getByRole('button',{name:'Help'})
    await help.click()
    const popover = page.locator('.fj-popover')
    await expect(popover).toBeFocused()
    await page.keyboard.press('Escape')
    expect(await popover.evaluate(el=>[el.hidden,el.inert,document.activeElement.textContent])).toEqual([true,true,'Help'])
    await help.click()
    await page.mouse.click(350,790)
    expect(await popover.evaluate(el=>el.hidden)).toBe(true)

    const menu = page.locator('.fj-menu')
    await menu.locator('summary').click()
    await page.keyboard.press('Tab')
    expect(await focused()).toBe('One')
    await page.keyboard.press('Escape')
    expect(await menu.evaluate(el=>[el.open,document.activeElement.localName])).toEqual([false,'summary'])

    await page.getByRole('button',{name:'Commands'}).click()
    await expect(page.getByRole('combobox',{name:'Search commands'})).toBeFocused()
    await page.keyboard.press('Escape')
    expect(await focused()).toBe('Commands')
  })
}

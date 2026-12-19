import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

test.beforeEach(async ({page})=>{
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {Popover} from './packages/react/src/popover.tsx'
      import {CommandCenter} from './packages/react/src/commands.tsx'
      import {GlassDialog,GlassDropdown} from './packages/react/src/overlays.tsx'
      import {GlassFloatingPanel} from './packages/react/src/floating.tsx'
      import {Drawer} from './packages/react/src/navigation.tsx'
      const items = ['Save','Preview'].map(label=>({id:label,label,onSelect:()=>window.selected=label}))
      function Layers() {
        const [open,setOpen] = useState(false)
        return <>
          <Drawer placement="bottom" material="frosted" title="Filters" trigger="Show filters">
            <Popover material="solid" trigger="Details">Help</Popover>
          </Drawer>
          <CommandCenter material="elevated" activeContexts={[]} items={items}/>
          <GlassDropdown contextMenu label="Options" items={items}/>
          <button onClick={()=>setOpen(true)}>Launch</button>
          <GlassDialog open={open} onClose={()=>setOpen(false)} title="Settings">
            <GlassFloatingPanel label="Details" trigger="Inspect" material="solid">
              <Popover tooltip trigger="Reach" material="crystal">Unique readers</Popover>
            </GlassFloatingPanel>
          </GlassDialog>
        </>
      }
      createRoot(document.querySelector('main')).render(<Layers/>)
    `}
  })
  await page.setViewportSize({width:320,height:600})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-material="glass"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('bottom sheet and commands keep their local finish over the workspace',async ({page})=>{
  const trigger = page.getByRole('button',{name:'Show filters'})
  await trigger.press('Enter')
  const sheet = page.getByRole('dialog',{name:'Filters'})
  await expect(sheet).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(sheet).toHaveCSS('translate','none')
  const rect = await sheet.boundingBox()
  expect(rect.y+rect.height).toBeCloseTo(600)
  const help = sheet.getByRole('button',{name:'Details'})
  await help.click()
  await expect(sheet.getByRole('dialog')).toHaveCSS('backdrop-filter','none')
  await page.keyboard.press('Escape')
  await expect(help).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.getByRole('button',{name:'Actions'}).click()
  const commands = page.getByRole('dialog',{name:'Command center'})
  await expect(commands).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(commands).toHaveCSS('backdrop-filter','none')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  expect(await page.evaluate(()=>window.selected)).toBe('Preview')
})

test('context menu supports secondary click, keyboard invocation and focus return',async ({page})=>{
  const trigger = page.getByRole('button',{name:'Options'})
  await trigger.click({button:'right'})
  await expect(page.getByRole('menuitem',{name:'Save'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.press('Shift+F10')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  expect(await page.evaluate(()=>window.selected)).toBe('Preview')
  await expect(trigger).toBeFocused()
})

test('tooltip and inspector dismiss one layer at a time inside a glass dialog',async ({page})=>{
  const launch = page.getByRole('button',{name:'Launch'})
  await launch.click()
  const inspect = page.getByRole('button',{name:'Inspect'})
  await inspect.click()
  const reach = page.getByRole('button',{name:'Reach'})
  await reach.hover()
  const tip = page.getByRole('tooltip')
  await expect(tip).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await tip.hover()
  await expect(tip).toBeVisible()
  await reach.focus()
  await expect(reach).toHaveAccessibleDescription('Unique readers')
  await page.keyboard.press('Escape')
  // A late pointer crossing during the exit transition cannot reopen help.
  const panel = page.locator('[role=tooltip]')
  await expect(panel).toHaveAttribute('hidden','')
  await panel.dispatchEvent('pointerover',{pointerType:'mouse'})
  await expect(panel).toBeHidden()
  // Nor can a stray enter or focus event on the trigger before the user asks again.
  await reach.dispatchEvent('pointerover',{pointerType:'mouse'})
  await reach.dispatchEvent('focusin')
  await page.waitForTimeout(300)
  await expect(panel).toBeHidden()
  await expect(reach).toBeFocused()
  // Leaving and re-entering the trigger asks again.
  await reach.dispatchEvent('pointerout',{pointerType:'mouse'})
  await reach.dispatchEvent('pointerover',{pointerType:'mouse'})
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(reach).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(inspect).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(launch).toBeFocused()
})

test('sheet grows from its trigger, releases focus immediately and can reverse before exit', async ({page})=>{
  const result = await page.evaluate(async ()=>{
    const trigger = document.querySelector('button[aria-haspopup=dialog]')
    const sheet = document.querySelector('.fj-drawer')
    trigger.focus()
    trigger.click()
    const animations = () => sheet.getAnimations().filter(a=>!a.effect.pseudoElement)
    const enter = animations()
    const flight = enter.find(a=>a.id==='fj-surface')
    flight.currentTime=0
    const start=sheet.getBoundingClientRect()
    const anchor=trigger.getBoundingClientRect()
    const from=Math.max(...['x','y','width','height'].map(key=>Math.abs(start[key]-anchor[key])))
    enter.forEach(a=>a.finish())
    getComputedStyle(sheet).opacity
    sheet.close()
    await Promise.resolve()
    const exit = animations()
    const released = document.activeElement===trigger && !sheet.open
    const inert = getComputedStyle(sheet).interactivity
    const hit = document.elementFromPoint(80,innerHeight-24)
    const passesThrough = !!hit && !sheet.contains(hit)
    exit.forEach(a=>a.currentTime=75)
    trigger.click()
    const reopened = sheet.open && sheet.contains(document.activeElement)
    return {from,released,inert,passesThrough,reopened,exit:exit.map(a=>a.id||a.transitionProperty)}
  })
  expect(result.from).toBeLessThan(1)
  expect(result.exit).toEqual(expect.arrayContaining(['fj-surface','overlay','display']))
  expect(result).toMatchObject({released:true,inert:'inert',passesThrough:true,reopened:true})
  await expect(page.locator('.fj-drawer')).toHaveCSS('translate','none')
  await page.keyboard.press('Escape')
  await expect(page.locator('.fj-drawer')).toHaveCSS('display','none')
})

test('context lens grows from a clamped click and leaves the menu inert on dismissal',async ({page})=>{
  const trigger = page.getByRole('button',{name:'Options'})
  await trigger.evaluate(el=>Object.assign(el.style,{position:'fixed',bottom:'12px',right:'10px'}))
  const rect = await trigger.boundingBox()
  await trigger.click({button:'right',position:{x:14,y:15}})
  const menu = page.locator('.fj-glass-menu')
  const origin = await menu.evaluate(el=>{
    const [x,y] = getComputedStyle(el).transformOrigin.split(' ').map(parseFloat)
    return [x+el.offsetLeft,y+el.offsetTop]
  })
  expect(Math.abs(origin[0]-rect.x-14)).toBeLessThan(2)
  expect(Math.abs(origin[1]-rect.y-15)).toBeLessThan(2)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(menu).toHaveAttribute('inert','')
  await expect(menu).toHaveCSS('display','none')
})

test('quiet settings skip surface and backdrop transitions',async ({page})=>{
  for (const mode of ['solid','none','contrast','system']) {
    await page.emulateMedia({reducedMotion:mode==='system'?'reduce':'no-preference'})
    const transitions = await page.evaluate(mode=>{
      const root = document.querySelector('main')
      root.dataset.fjordMaterial=mode==='solid'?'solid':'glass'
      root.dataset.fjordMotion=mode==='none'?'none':'spring'
      root.dataset.fjordPreset=mode==='contrast'?'contrast':''
      const sheet = document.querySelector('.fj-drawer')
      sheet.showModal()
      const count = sheet.getAnimations({subtree:true}).filter(a=>a.effect.target===sheet).length
      sheet.close()
      return count + sheet.getAnimations({subtree:true}).filter(a=>a.effect.target===sheet).length
    },mode)
    expect(transitions,mode).toBe(0)
  }
})

test('side drawers enter from the trailing edge in each writing direction', async ({page})=>{
  const starts = await page.evaluate(()=>['ltr','rtl'].map(dir=>{
    const drawer = document.createElement('dialog')
    drawer.className='fj-modal fj-pane fj-drawer'
    drawer.dir=dir
    document.querySelector('main').append(drawer)
    drawer.showModal()
    const start = drawer.getAnimations().find(a=>a.transitionProperty==='translate').effect.getKeyframes()[0].translate
    drawer.close()
    drawer.remove()
    return parseFloat(start)
  }))
  expect(starts[0]).toBeGreaterThan(0)
  expect(starts[1]).toBe(-starts[0])
})

test('Liquid menu matches its opener at both ends and bends the backdrop only in flight',async ({page})=>{
  const trigger=page.getByRole('button',{name:'Options'})
  await trigger.focus()
  const result=await trigger.evaluate(async button=>{
    const menu=document.getElementById(button.getAttribute('aria-controls'))
    const bounds=()=>['x','y','width','height'].map(k=>menu.getBoundingClientRect()[k])
    const error=()=>Math.max(...bounds().map((v,i)=>Math.abs(v-button.getBoundingClientRect()[['x','y','width','height'][i]])))
    const flight=()=>menu.getAnimations().find(a=>a.id==='fj-surface')
    button.click()
    await Promise.resolve()
    const entry=flight()
    entry.pause()
    entry.currentTime=0
    const start=error()
    const rows=menu.getAnimations({subtree:true}).filter(a=>a.id==='fj-reveal')
    const delays=rows.map(a=>a.effect.getTiming().delay)
    const duration=entry.effect.getTiming().duration
    entry.currentTime=duration*.42
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const field=document.querySelector('filter[id^="fj-flight-"] feDisplacementMap')
    const bend=Number(field.getAttribute('scale'))
    const overshoot=menu.getBoundingClientRect().height/menu.offsetHeight
    entry.finish()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const settled=!field.isConnected
    menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
    await Promise.resolve()  // React commit
    await Promise.resolve()  // hidden attribute observer
    const exit=flight()
    exit.pause()
    exit.currentTime=exit.effect.getTiming().duration-1
    const end=error()
    exit.finish()
    return {start,end,bend,overshoot,delays,settled}
  })
  expect(result.start).toBeLessThan(1)
  expect(result.end).toBeLessThan(2)
  expect(result.delays[1]).toBeGreaterThan(result.delays[0])
  expect(result.overshoot).toBeGreaterThan(1)
  expect(result.bend).toBeGreaterThan(0)
  expect(result.settled).toBe(true)
  await expect(trigger).toBeFocused()
  await expect(page.locator('filter[id^="fj-flight-"]')).toHaveCount(0)
})

test('dialog motion responds to an accessibility change mid-flight and stays off in Reduced',async ({page})=>{
  const launch=page.getByRole('button',{name:'Launch',exact:true})
  const dialog=page.locator('.fj-glass-dialog')
  await launch.focus()
  const distance=await launch.evaluate(async button=>{
    button.click()
    await Promise.resolve()
    const el=document.querySelector('.fj-glass-dialog')
    const effect=el.getAnimations().find(a=>a.id==='fj-surface')
    effect.pause()
    effect.currentTime=0
    return Math.abs(button.getBoundingClientRect().x-el.getBoundingClientRect().x)
  })
  expect(distance).toBeLessThan(1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(dialog).not.toHaveAttribute('data-fj-morph')
  await expect(dialog).toBeVisible()
  await expect(page.locator('filter[id^="fj-flight-"]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(launch).toBeFocused()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.locator('main').evaluate(el=>el.dataset.fjordMotion='reduced')
  await launch.click()
  await expect(dialog).toBeVisible()
  await expect(dialog).not.toHaveAttribute('data-fj-morph')
  expect(await dialog.evaluate(el=>el.getAnimations().length)).toBe(0)
})

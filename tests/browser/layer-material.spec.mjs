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
  await expect(tip).toBeHidden()
  await expect(reach).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(inspect).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(launch).toBeFocused()
})

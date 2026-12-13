import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

test.beforeEach(async ({page})=>{
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {DashboardBuilder} from './packages/react/src/dashboard.tsx'
      import {KanbanBoard} from './packages/react/src/kanban.tsx'
      const columns = ['Plan','Review'].map(title=>({id:title,title}))
      const cards = ['Welcome','Reminder'].map(title=>({id:title,title,columnId:'Plan'}))
      const widgets = ['Sales','Orders'].map(title=>({title,id:title,content:<p>Report</p>}))
      createRoot(document.querySelector('main')).render(<>
        <DashboardBuilder label="Overview" widgets={widgets} material="elevated"/>
        <KanbanBoard selectable label="Board" columns={columns} defaultCards={cards} material="frosted"/>
        <KanbanBoard label="Locked selection" columns={columns} cards={cards} selectable
          material="solid" selectedId="Reminder" onSelectionChange={id=>window.requested=id}/>
      </>)
    `}
  })
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-background="fjord" data-fjord-material="glass"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('Kanban selection follows a moved card without blurring each row',async ({page})=>{
  const board = page.getByRole('group',{name:'Board',exact:true})
  const card = board.locator('[data-card=Welcome]')
  const name = card.getByRole('button',{name:'Welcome',exact:true})
  await expect(board.locator('[data-column=Plan]')).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(card).toHaveCSS('backdrop-filter','none')
  await name.press('Space')
  await expect(name).toHaveAttribute('aria-pressed','true')
  await card.getByRole('button',{name:'Move Welcome down'}).press('Enter')
  await expect(card.locator('select')).toBeFocused()
  await card.getByRole('button',{name:'Move Welcome up'}).press('Enter')
  await expect(card.getByRole('button',{name:'Move Welcome down'})).not.toBeDisabled()
  await card.locator('select').selectOption('Review')
  await expect(board.locator('[data-column=Review]')).toContainText('Welcome')
  await expect(card.locator('select')).toBeFocused()
  await expect(name).toHaveAttribute('aria-pressed','true')
  await name.press('Enter')
  await expect(name).toHaveAttribute('aria-pressed','false')

  const locked = page.getByRole('group',{name:'Locked selection'})
  await expect(locked.locator('[data-column=Plan]')).toHaveCSS('backdrop-filter','none')
  await locked.getByRole('button',{name:'Welcome',exact:true}).click()
  expect(await page.evaluate(()=>window.requested)).toBe('Welcome')
  await expect(locked.getByRole('button',{name:'Reminder',exact:true})).toHaveAttribute('aria-pressed','true')
})

test('dashboard customization works on mobile and restores opaque space in contrast mode',async ({page})=>{
  await page.setViewportSize({width:320,height:720})
  const widget = page.locator('[data-widget=Sales]')
  await expect(widget).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await page.getByRole('button',{name:'Customize'}).press('Enter')
  await expect(page.locator('.fj-dashboard-settings')).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await widget.getByRole('button',{name:'Move Sales later'}).press('Enter')
  await expect(widget.getByRole('button',{name:'Move Sales earlier'})).toBeFocused()
  await page.getByRole('checkbox',{name:'Orders'}).press('Space')
  await expect(page.locator('[data-widget=Orders]')).toBeHidden()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  for(const pane of [widget,page.locator('.fj-dashboard-settings'),page.locator('[data-column=Plan]').first()]){
    await expect(pane).toHaveCSS('backdrop-filter','none')
  }
  await expect(page.locator('[data-card=Welcome]').first()).toHaveCSS('background-color','rgb(255, 255, 255)')
})

test('dropping a selected card retains its highlight and clears the target cue',async ({page})=>{
  const board = page.getByRole('group',{name:'Board',exact:true})
  const card = board.locator('[data-card=Welcome]')
  const destination = board.locator('[data-column=Review]')
  const name = card.getByRole('button',{name:'Welcome',exact:true})
  await name.click()
  await card.dragTo(destination)
  await expect(destination.locator('[data-card=Welcome]')).toBeVisible()
  await expect(name).toHaveAttribute('aria-pressed','true')
  await expect(board.locator('[data-target],[data-dragging]')).toHaveCount(0)
})

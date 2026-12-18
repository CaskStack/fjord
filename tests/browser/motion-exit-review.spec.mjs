// Review finding: a quick second keyboard move is lost while the reorder holds the old order on screen.
import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

async function mount(page,{reducedMotion=false}={}) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {useState} from 'react'
      import {KanbanBoard,DashboardBuilder} from './packages/react/src/index.tsx'
      const widgets=['One','Two','Three'].map(title=>({id:title.toLowerCase(),title,content:<p>{title} body</p>}))
      const columns=[{id:'todo',title:'To do'}]
      function App(){
        const [cards,setCards]=useState(['Alpha','Beta','Gamma'].map(title=>({id:title.toLowerCase(),title,columnId:'todo'})))
        return <>
          <KanbanBoard label="Board" columns={columns} cards={cards} onChange={setCards} />
          <DashboardBuilder label="Report" widgets={widgets} />
        </>
      }
      createRoot(document.querySelector('main')).render(<App/>)
    `}
  })
  await page.setViewportSize({width:900,height:1400})
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html><link rel="stylesheet" href="/packages/css/style.css"><main></main>')
  await page.addScriptTag({content:outputFiles[0].text})
  await expect(page.locator('.fj-kanban')).toBeVisible()
}

for (const reducedMotion of [false,true]) {
  test('a fast double press of Enter moves a dashboard widget twice'+(reducedMotion?' (reduced motion)':''),async ({page})=>{
    await mount(page,{reducedMotion})
    await page.getByRole('button',{name:'Customize'}).click()
    await page.getByRole('button',{name:'Move Three earlier'}).focus()
    // Two quick presses, as a fast typist or key repeat produces.
    // Two activations a task apart, inside one frame. Two real page.keyboard.press('Enter') calls hit this in about 4 of 10 runs.
    await page.evaluate(()=>new Promise(done=>{ document.activeElement.click(); setTimeout(()=>{ document.activeElement.click(); done() }) }))
    await expect.poll(()=>page.locator('[data-widget]').evaluateAll(items=>items.map(el=>el.dataset.widget).join(','))).toBe('three,one,two')
  })

  test('two quick key presses move a kanban card twice'+(reducedMotion?' (reduced motion)':''),async ({page})=>{
    await mount(page,{reducedMotion})
    await page.getByRole('button',{name:'Move Gamma up'}).focus()
    // Two activations a task apart, inside one frame. Two real page.keyboard.press('Enter') calls hit this in about 4 of 10 runs.
    await page.evaluate(()=>new Promise(done=>{ document.activeElement.click(); setTimeout(()=>{ document.activeElement.click(); done() }) }))
    await expect.poll(()=>page.locator('li[data-card]').evaluateAll(items=>items.map(el=>el.dataset.card).join(','))).toBe('gamma,alpha,beta')
  })
}

import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

async function mount(page, contents, origin = false) {
  // Device storage needs a real origin, not about:blank.
  if (origin) await page.goto('/examples/')
  const {outputFiles} = await build({bundle:true, write:false, jsx:'automatic', stdin:{
    loader:'jsx', resolveDir:process.cwd(), contents,
  }})
  await page.setContent('<!doctype html><main></main>')
  await page.addScriptTag({content:outputFiles[0].text})
}

const react = `
  import {createRoot} from 'react-dom/client'
  const root = createRoot(document.querySelector('main'))
`

test('Vue dialog stays open when a nested file picker is cancelled', async ({page}) => {
  await mount(page, `
    import {createApp,ref,h} from 'vue'
    import {FjordDialog} from './packages/vue/src/index.ts'
    const open = ref(true)
    window.requests = []
    createApp({render:()=>h(FjordDialog,{title:'Upload',modelValue:open.value,
      'onUpdate:modelValue':v=>{requests.push(v); open.value=v}
    },()=>h('input',{type:'file','aria-label':'Attachment'}))}).mount('main')
  `)
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  // The event a file input fires when its picker is dismissed.
  await page.getByLabel('Attachment').evaluate(input => input.dispatchEvent(new Event('cancel',{bubbles:true})))
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => requests)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  expect(await page.evaluate(() => requests)).toEqual([false])
})

test('SmartForm submits an optional invalid initial date as the blank it shows', async ({page}) => {
  await mount(page, react + `
    import {SmartForm} from './packages/workspace/src/forms.tsx'
    window.sent = []
    root.render(<SmartForm label="Dates" steps={[{title:'Dates',fields:[
      {name:'date',label:'Start',type:'date',required:true},
      {name:'end',label:'End',type:'date'}
    ]}]} initialValues={{date:'2024-02-29',end:'2026-02-30'}} onSubmit={v=>{sent.push(v)}}/>)
  `)
  await expect(page.getByLabel('End')).toHaveValue('')
  await page.getByText('Submit',{exact:true}).click()
  await expect.poll(() => page.evaluate(() => sent)).toEqual([{date:'2024-02-29',end:''}])
  await expect(page.getByLabel('End')).not.toHaveAttribute('aria-invalid','true')
})

test('controlled periods announce the latest choice when earlier clicks commit late', async ({page}) => {
  await mount(page, react + `
    import {PeriodSwitcher} from './packages/charts/src/index.tsx'
    const config = {kind:'grouped-bar',title:'Sales',labels:['A','B','C'],
      series:[{name:'First',values:[1,2,3]},{name:'Second',values:[3,2,1]}]}
    const periods=['A','B','C'].map(id=>({id,label:id,config}))
    window.show = value => root.render(<PeriodSwitcher label="Range" periods={periods} value={value}/>)
    show('A')
  `)
  const radio = name => page.getByRole('radio',{name})
  const show = async name => {
    await page.evaluate(id=>window.show(id),name)
    await expect(radio(name)).toBeChecked()
  }
  await radio('B').click()
  await radio('C').click()
  await show('B')
  await expect(page.locator('.fj-periods-status')).toBeEmpty()
  await show('C')
  await expect(page.locator('.fj-periods-status')).toHaveText('C selected.')
})

test('dashboards sharing a layout notify their host and refuse edits to removed widgets', async ({page}) => {
  await mount(page, react + `
    import {AnalyticsDashboard} from './packages/workspace/src/analytics.tsx'
    const data = {labels:['Jan','Feb','Mar'],series:[{name:'Clicks',values:[1,2,3]}],storageKey:'fjord.test.layout'}
    window.changes = []
    root.render(<>
      <section id="first"><AnalyticsDashboard label="First" {...data}/></section>
      <section id="second"><AnalyticsDashboard label="Second" {...data}
        onWidgetsChange={w=>changes.push(w.map(x=>x.id))}/></section>
    </>)
  `, true)
  const first = page.locator('#first')
  const second = page.locator('#second')
  await second.getByRole('button',{name:'Edit Total'}).click()
  await expect(second.getByRole('form',{name:'Edit widget'})).toBeVisible()
  await first.getByRole('button',{name:'Edit Total'}).click()
  await first.getByRole('button',{name:'Remove widget'}).click()
  await expect.poll(() => page.evaluate(() => changes)).toEqual([['trend']])
  await second.getByRole('button',{name:'Save widget'}).click()
  await expect(second.getByRole('status').filter({hasText:'removed'})).toHaveText('Total was removed in another view.')
  await expect(second.getByRole('form',{name:'Edit widget'})).toBeHidden()
  await expect(second.getByRole('button',{name:'Add widget'})).toBeFocused()
  expect(await page.evaluate(() => changes)).toEqual([['trend']])
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('fjord.test.layout')).widgets.map(w=>w.id))).toEqual(['trend'])
})

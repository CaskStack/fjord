import {test,expect} from '@playwright/test'
import {mount,react} from './mount.mjs'

const click=(scope,name)=>scope.getByRole('button',{name,exact:true}).click()

test('changing grid scope discards edits, focus and filters even with identical row IDs',async({page})=>{
  await mount(page,react+`
    import {DataGrid} from './packages/workspace/src/grid.tsx'
    window.edits=[]
    window.swap=account=>root.render(<DataGrid label={account} storageKey={account}
      columns={[{key:'name',label:'Name',editable:true}]}
      rows={[{id:1,name:account}]} onEdit={(row,key,value)=>edits.push({account,value})}/>)
    swap('A')
  `,true)
  const grid=page.getByRole('grid')
  async function swap(account) {
    await page.evaluate(account=>window.swap(account),account)
    await expect(grid).toHaveAccessibleName(account)
  }
  for(const account of ['B','C']) {
    await grid.focus()
    await grid.press('ArrowDown')
    await grid.press('F2')
    await page.getByLabel('Edit Name',{exact:true}).fill('Pending edit')
    await swap(account)
    if(account==='B') await page.keyboard.press('Enter')
    else await page.getByRole('searchbox').focus()
    await expect(page.getByLabel('Edit Name',{exact:true})).toHaveCount(0)
    expect(await page.evaluate(()=>edits)).toEqual([])
  }
  await page.getByRole('searchbox').fill('C')
  await swap('D')
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

async function dashboards(page,delayStorage=false) {
  await mount(page,react+`
    import {AnalyticsDashboard as D} from './packages/workspace/src/analytics.tsx'
    const data={labels:['Jan','Feb'],series:[{name:'Clicks',values:[5,8]}],storageKey:'example'}
    if(${delayStorage}) addEventListener('storage',event=>event.stopImmediatePropagation(),true)
    window.calls=[]
    window.show=version=>root.render(<>
      <section id="one"><D {...data} label="One"/></section>
      <section id="two"><D {...data} label="Two" onWidgetsChange={()=>calls.push(version)}/></section>
      <p id="version">{version}</p>
    </>)
    show(1)
  `,true)
  await expect(page.locator('#version')).toHaveText('1')
  return [page.locator('#one'),page.locator('#two')]
}
async function add(scope,name) {
  await click(scope,'Add widget')
  await scope.getByLabel('Widget title').fill(name)
  await click(scope,'Save widget')
}
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.example).widgets)

test('same-document synchronization calls the current host once without echo',async({page})=>{
  const [one]=await dashboards(page)
  await page.evaluate(()=>show(2))
  await expect(page.locator('#version')).toHaveText('2')
  await add(one,'Original')
  expect(await page.evaluate(()=>calls)).toEqual([2])
})

for(const action of ['Save widget','Remove widget']) {
  test(action+' cannot change a replacement with the same title',async({page})=>{
    const [one,two]=await dashboards(page)
    await add(one,'Original')
    const original=(await saved(page)).at(-1)
    await click(two,'Edit Original')
    await two.getByLabel('Widget title').fill('Obsolete')
    await click(one,'Edit Original')
    await click(one,'Remove widget')
    await add(one,'Original')
    const before=await saved(page)
    expect(before.at(-1).id).not.toBe(original.id)
    await click(two,action)
    await expect(two.getByText('Original was removed in another view.')).toBeVisible()
    expect(await saved(page)).toEqual(before)
  })
}

test('widget edits reject concurrent content changes but preserve independent sizing',async({page})=>{
  const [one,two]=await dashboards(page)
  await click(two,'Edit Total')
  await click(one,'Edit Total')
  await one.getByLabel('Widget title').fill('Amount')
  await click(one,'Save widget')
  await click(two,'Save widget')
  await expect(two.getByText('Total changed in another view.')).toBeVisible()
  await click(two,'Edit Amount')
  await click(one,'Customize')
  await click(one,'Full width · Amount')
  await two.getByLabel('Widget title').fill('Sales')
  await click(two,'Save widget')
  expect((await saved(page))[0]).toMatchObject({title:'Sales',wide:true})
})

test('other tabs see deletion, key removal and storage clear',async({page,context})=>{
  const [one]=await dashboards(page)
  const other=await context.newPage()
  const [remote]=await dashboards(other)
  const settings=await context.newPage()
  await settings.goto('/packages/css/style.css')
  const total=remote.getByRole('button',{name:'Edit Total'})
  for(const clear of [false,true]) {
    await expect(total).toBeVisible()
    await page.bringToFront()
    await click(one,'Edit Total')
    await click(one,'Remove widget')
    await expect(total).toHaveCount(0)
    await other.bringToFront()
    await add(remote,'From another tab')
    expect((await saved(page)).map(w=>w.title)).toEqual(['Trend','From another tab'])
    await expect(one.getByRole('button',{name:'Edit From another tab'})).toBeVisible()
    await settings.evaluate(clear=>clear?localStorage.clear():localStorage.removeItem('example'),clear)
    await expect(total).toBeVisible()
    await expect(one.getByRole('button',{name:'Edit Total'})).toBeVisible()
  }
})

test('a missed storage event cannot resurrect deleted widgets',async({page,context})=>{
  const [one]=await dashboards(page)
  const other=await context.newPage()
  const [remote]=await dashboards(other,true)
  await click(remote,'Add widget')
  await remote.getByLabel('Widget title').fill('Late')
  await page.bringToFront()
  await click(one,'Edit Total')
  await click(one,'Remove widget')
  await other.bringToFront()
  await expect.poll(()=>saved(other)).toHaveLength(1)
  await expect(remote.getByRole('button',{name:'Edit Total'})).toBeVisible()
  await click(remote,'Save widget')
  await expect(remote.getByText(/Layout changed in another view/)).toBeVisible()
  expect((await saved(page)).map(w=>w.title)).toEqual(['Trend'])
})

test('glass tooltips and chart tips blur while solid surfaces stay plain',async({page,browserName})=>{
  await mount(page,react+`
    import {Popover} from './packages/react/src/popover.tsx'
    root.render(<><Popover material="crystal" tooltip trigger="Info">Help</Popover>
      <div data-fjord-material="glass"><span className="fj-chart-tip">Chart</span>
        <div className="fj-card" data-fjord-material="solid">Plain</div></div></>)
  `,true)
  await page.addStyleTag({url:'/packages/css/style.css'})
  await page.getByRole('button',{name:'Info'}).focus()
  const tip=page.getByRole('tooltip')
  const chart=page.locator('.fj-chart-tip')
  await expect(tip).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(chart).toHaveCSS('backdrop-filter',/blur\(12px\)/)
  await expect(page.locator('.fj-card')).toHaveCSS('backdrop-filter','none')
  if(browserName==='chromium') {
    const session=await page.context().newCDPSession(page)
    await session.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]})
    for(const el of [tip,chart]) await expect(el).toHaveCSS('backdrop-filter','none')
  }
})

test('first deliberate hover opens help after keyboard dismissal away from the pointer',async({page})=>{
  await mount(page,react+`
    import {Popover} from './packages/react/src/popover.tsx'
    root.render(<Popover tooltip trigger="Info">Help</Popover>)
  `)
  const info=page.getByRole('button',{name:'Info'})
  const tip=page.getByRole('tooltip')
  await page.mouse.move(700,500)
  await info.focus()
  await expect(tip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tip).toBeHidden()
  await info.dispatchEvent('focusin')
  await expect(tip).toBeHidden()
  await info.hover()
  await expect(tip).toBeVisible()
})

test('an external reset allows the same period to be announced again',async({page})=>{
  await mount(page,react+`
    import {PeriodSwitcher} from './packages/charts/src/index.tsx'
    const config={kind:'area',title:'Volume',labels:['One','Two'],series:[{name:'Metric',values:[2,4]}]}
    const periods=['A','B'].map(id=>({id,label:id,config}))
    window.show=id=>root.render(<PeriodSwitcher periods={periods} label="Compare" value={id} onChange={show}/>)
    show('A')
  `)
  const status=page.locator('.fj-periods-status')
  for(let i=0;i<2;i++) {
    await page.getByRole('radio',{name:'B',exact:true}).click()
    await expect(status).toHaveText('B selected.')
    await page.evaluate(()=>show('A'))
    await expect(status).toBeEmpty()
  }
})

test('malformed assistant output keeps the report mounted with retry available',async({page})=>{
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await mount(page,react+`
    import {AssistedReport} from './examples/assistant/assistant.jsx'
    import {selection} from './examples/assistant/sample.mjs'
    async function* response(){
      yield {state:'writing',chunk:'Weekly results',result:{records:3}}
      yield {state:'report',suggestion:'Email'}
    }
    root.render(<AssistedReport {...selection('This week','All')} apply={()=>{}} transport={response}>
      <p>Report contents</p></AssistedReport>)
  `)
  await click(page,'Ask report assistant')
  await click(page,'Ask')
  await expect(page.locator('.fj-agent')).toHaveAttribute('data-state','error')
  await expect(page.getByText('Report contents')).toBeVisible()
  await expect(page.getByRole('button',{name:/Retry/})).toBeVisible()
  expect(errors).toEqual([])
})

test('dates outside the native range cannot be submitted invisibly',async({page})=>{
  await mount(page,react+`
    import {SmartForm} from './packages/workspace/src/forms.tsx'
    window.sent=[]
    root.render(<SmartForm label="Dates" steps={[{title:'Dates',fields:[
      {name:'date',label:'Start',type:'date',required:true},
      {name:'end',label:'End',type:'date'}
    ]}]} initialValues={{date:'275760-09-14',end:'300000-01-01'}} onSubmit={v=>{sent.push(v)}}/>)
  `)
  await expect(page.getByLabel('Start')).toHaveValue('')
  await expect(page.getByLabel('End')).toHaveValue('')
  await click(page,'Submit')
  await expect(page.getByLabel('Start')).toHaveAttribute('aria-invalid','true')
  expect(await page.evaluate(()=>sent)).toEqual([])
  await page.getByLabel('Start').fill('2024-02-29')
  await click(page,'Submit')
  await expect.poll(()=>page.evaluate(()=>sent)).toEqual([{date:'2024-02-29',end:''}])
})

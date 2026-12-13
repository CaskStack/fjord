import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

const {outputFiles} = await build({
  bundle:true, write:false, minify:true, jsx:'automatic',
  stdin:{resolveDir:process.cwd(), loader:'jsx',contents:`
    import {createRoot} from 'react-dom/client'
    import {Table,DataTable,VirtualGrid,TreeView,SplitPane} from '@caskstack/fjord-react'
    const rows = Array.from({length:10000},(_,i)=>({id:i+1,name:'Team '+(i+1),channel:i%2?'SMS':'Email'}))
    const columns = [{key:'name',label:'Team'},{key:'channel',label:'Channel',filterable:true}]
    createRoot(document.querySelector('main')).render(<>
      <DataTable material="frosted" caption="Campaigns" columns={columns} rows={rows.slice(0,50)}
        selectable columnVisibility pageSize={25} />
      <SplitPane material="glass" label="Audience" primary={
        <TreeView label="Lists" items={[{id:'a',label:'Mail'},{id:'b',label:'SMS'}]}/>
      } secondary={<VirtualGrid material="crystal" label="Teams" rows={rows} columns={columns}/>}/>
      <Table material="solid" caption="Plain"><tbody><tr><td>Solid</td></tr></tbody></Table>
    </>)
  `},
})

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html data-fjord-mode="light"><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-background="aurora" data-fjord-material="elevated"></main></html>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('glass tables keep one sticky header while filtering, paging and selecting rows', async ({page})=>{
  await page.setViewportSize({width:320,height:700})
  const region = page.getByRole('region',{name:'Campaigns'})
  const header = region.locator('thead')
  for (const area of [region,header,page.locator('.fj-table-tools').first(),page.locator('.fj-table-tools').last()]) {
    await expect(area).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  }
  await expect(page.getByRole('region',{name:'Plain'})).toHaveCSS('backdrop-filter','none')
  await page.getByLabel('Select row 1',{exact:true}).check()
  await expect(region.locator('tr[data-selected=true] td').first()).not.toHaveCSS('box-shadow','none')
  await region.evaluate(el=>{el.scrollTop=300})
  await expect.poll(()=>region.evaluate(el=>Math.abs(el.querySelector('thead').getBoundingClientRect().top-el.getBoundingClientRect().top))).toBeLessThan(2)
  await page.getByRole('button',{name:'Next'}).click()
  await expect.poll(()=>region.evaluate(el=>el.scrollTop)).toBe(0)
  await expect(page.getByLabel('Select row 26')).toHaveCount(1)
  await page.getByLabel('Filter by Channel').selectOption({label:'Email'})
  await page.getByText('Columns',{exact:true}).click()
  await page.getByRole('checkbox',{name:'Channel'}).uncheck()
  await expect(region.getByRole('columnheader')).toHaveCount(2)
  await expect(page.getByLabel('Select row 1',{exact:true})).toBeChecked()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(header).toHaveCSS('backdrop-filter','none')
  await expect(region).toHaveCSS('backdrop-filter','none')
  await expect(page.locator('.fj-table-columns')).toHaveCSS('background-color','rgb(255, 255, 255)')
})

test('split views inherit their material while a nested grid keeps a bounded row window',async ({page})=>{
  const grid = page.getByRole('grid')
  const tree = page.getByRole('tree')
  const header = grid.locator('[aria-rowindex="1"]')
  for (const area of [tree,page.locator('.fj-split-rail')]) {
    await expect(area).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  }
  await expect(header).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(grid).toHaveAttribute('aria-rowcount','10001')
  await tree.press('End')
  await tree.press('Enter')
  await expect(tree.getByRole('treeitem',{selected:true})).toHaveText('SMS')
  await page.getByRole('separator').press('ArrowRight')
  await expect(page.getByRole('separator')).toHaveAttribute('aria-valuenow','31')
  await grid.press('Control+End')
  await expect(grid.getByText('Team 10000',{exact:true})).toBeVisible()
  expect(await grid.getByRole('row').count()).toBeLessThan(20)
  const geometry = await grid.evaluate(el=>{
    const bounds = el.getBoundingClientRect()
    const start = el.querySelector('[aria-rowindex="1"]').getBoundingClientRect()
    const end = el.querySelector('[aria-rowindex="10001"]').getBoundingClientRect()
    return [start.height, start.top - bounds.top - el.clientTop, end.bottom - bounds.top - el.clientTop - el.clientHeight]
  })
  expect(geometry[0]).toBe(44)
  expect(Math.abs(geometry[1])).toBeLessThan(1)
  expect(Math.abs(geometry[2])).toBeLessThan(1)
  await expect(grid.getByRole('gridcell').last()).toHaveCSS('backdrop-filter','none')
  await page.emulateMedia({forcedColors:'active'})
  for (const area of [grid,tree,header]) await expect(area).toHaveCSS('backdrop-filter','none')
})

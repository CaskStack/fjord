import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

async function mount(page, contents) {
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

for (const action of ['disable', 'Escape']) {
  test('SlideToConfirm cancels an active drag on ' + action, async ({page}) => {
    await mount(page, react + `
      import {SlideToConfirm} from './packages/react/src/micro.tsx'
      window.calls = 0
      window.draw = disabled => root.render(<SlideToConfirm label="Send" disabled={disabled}
        onConfirm={() => window.calls++}/>)
      draw(false)
    `)
    await page.addStyleTag({content:'.fj-slide{width:300px}.fj-slide-thumb{display:block;width:32px;height:32px}'})
    const thumb = page.getByRole('slider')
    const {x,y} = await thumb.boundingBox()
    const start = async () => {
      await page.mouse.move(x+8,y+8)
      await page.mouse.down()
      await page.mouse.move(x+150,y+8)
    }
    await start()
    if (action === 'disable') {
      await page.mouse.move(x+290,y+8)
      await page.evaluate(() => draw(true))
      await expect(thumb).toHaveAttribute('aria-disabled','true')
    } else {
      await page.keyboard.press('Escape')
      await page.mouse.move(x+290,y+8)
    }
    await page.mouse.up()
    expect(await page.evaluate(() => window.calls)).toBe(0)
    await expect(thumb).toHaveAttribute('aria-valuenow','0')
    await page.evaluate(() => draw(false))
    await expect(thumb).toBeEnabled()
    await start()
    await page.mouse.move(x+290,y+8)
    await page.mouse.up()
    expect(await page.evaluate(() => window.calls)).toBe(1)
  })
}

test('SmartForm rejects impossible initial dates and accepts leap days and optional blanks', async ({page}) => {
  await mount(page, react + `
    import {SmartForm} from './packages/workspace/src/forms.tsx'
    window.sent = []
    root.render(<SmartForm label="Dates" steps={[{title:'Dates',fields:[
      {name:'date',label:'Start',type:'date',required:true},
      {name:'end',label:'End',type:'date'}
    ]}]} initialValues={{date:'2026-02-31'}} onSubmit={v=>{sent.push(v)}}/>)
  `)
  const date = page.getByLabel('Start')
  await expect(date).toHaveValue('')
  await page.getByText('Submit',{exact:true}).click()
  await expect(date).toHaveAttribute('aria-invalid','true')
  expect(await page.evaluate(() => sent)).toEqual([])
  await date.fill('2024-02-29')
  await page.getByText('Submit',{exact:true}).click()
  expect(await page.evaluate(() => sent)).toEqual([{date:'2024-02-29',end:''}])
})

test('Vue dialog lets its parent decline Escape and later accept it once', async ({page}) => {
  await mount(page, `
    import {createApp,ref,h} from 'vue'
    import {FjordDialog} from './packages/vue/src/index.ts'
    const open = ref(true)
    window.requests = []
    createApp({render:()=>h(FjordDialog,{title:'Draft',modelValue:open.value,
      'onUpdate:modelValue':v=>{if(requests.push(v)===2) open.value=v}
    })}).mount('main')
  `)
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => requests)).toEqual([false])
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  expect(await page.evaluate(() => requests)).toEqual([false,false])
})

const charts = react + `
  import {Chart,PeriodSwitcher} from './packages/charts/src/index.tsx'
  const config = {kind:'grouped-bar',title:'Sales',labels:['A','B','C'],
    series:[{name:'First',values:[1,2,3]},{name:'Second',values:[3,2,1]}]}
`

test('dense sparkline repaints for scoped and system theme changes without resizing', async ({page}) => {
  await page.emulateMedia({colorScheme:'light'})
  await mount(page, charts + `
    document.querySelector('main').style.colorScheme='light dark'
    root.render(<Chart config={{kind:'sparkline',title:'Samples',
      labels:Array.from({length:1000},(_,i)=>String(i)),series:[{name:'Line',values:Array(1000).fill(1)}]}}/>)
  `)
  const ink = () => page.locator('canvas').evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(Math.floor(canvas.width/2),0,1,canvas.height).data
    for(let i=0;i<pixels.length;i+=4) if(pixels[i+3]===255) return [...pixels.slice(i,i+3)]
  })
  await expect.poll(ink).toEqual([8,125,186])
  await page.locator('main').evaluate(el => el.style.colorScheme='dark')
  await expect.poll(ink).toEqual([77,179,234])
  await page.locator('main').evaluate(el => el.style.colorScheme='light dark')
  await expect.poll(ink).toEqual([8,125,186])
  await page.emulateMedia({colorScheme:'dark'})
  await expect.poll(ink).toEqual([77,179,234])
})

test('explicit numeric palette colours stay fixed in dark mode for plot and legend', async ({page}) => {
  await mount(page, charts + `
    document.documentElement.style.colorScheme='dark'
    config.series[0].color='#008573'
    config.series[1].color='#807400'
    root.render(<Chart config={config}/>)
  `)
  for (const [i,color] of ['rgb(0, 133, 115)','rgb(128, 116, 0)'].entries()) {
    await expect(page.locator('.fj-chart-grow').nth(i)).toHaveCSS('fill',color)
    await expect(page.locator('.fj-chart-row button span').nth(i)).toHaveCSS('color',color)
  }
})

test('controlled periods forget superseded requests but announce delayed acceptance', async ({page}) => {
  await mount(page, charts + `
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
  await show('C')
  await show('B')
  await show('A')
  await expect(page.locator('.fj-periods-status')).toBeEmpty()
  await radio('C').click()
  await show('A')
  await show('C')
  await expect(page.locator('.fj-periods-status')).toHaveText('C selected.')
})

import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

const {outputFiles} = await build({
  bundle:true, write:false, minify:true, jsx:'automatic',
  stdin:{resolveDir:process.cwd(), loader:'jsx', contents:`
    import {createRoot} from 'react-dom/client'
    import {Slider, RangeSlider, Stepper, SplitButton} from '@caskstack/fjord-react'
    window.actions = []
    createRoot(document.querySelector('main')).render(<form data-fjord-material="glass">
      <Slider label="Opacity" name="opacity" defaultValue={40}/>
      <RangeSlider label="Price" names={['min','max']} defaultValue={[20,80]}/>
      <Stepper label="Guests" name="guests" min={1} max={3} defaultValue={2}/>
      <SplitButton label="Save" onClick={()=>actions.push('saved')}
        items={[{label:'Send',onSelect:()=>actions.push('sent')}]}/>
      <button type="reset">Reset</button>
      <Slider label="Locked" value={21} onChange={v=>actions.push(v)} material="solid"/>
    </form>)
  `}
})
test.beforeEach(async ({page})=>{
  await page.setViewportSize({width:320,height:800})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main></main>')
  await page.addScriptTag({content:outputFiles[0].text})
  await expect(page.getByRole('spinbutton')).toBeVisible()
})

test('sliders and stepper respect keyboard limits, controlled values and form reset',async ({page})=>{
  const slider = name=>page.getByRole('slider',{name,exact:true})
  await slider('Opacity').press('ArrowRight')
  await slider('Price minimum').press('End')
  await expect(slider('Price minimum')).toHaveValue('80')
  await slider('Price maximum').press('Home')
  await slider('Price maximum').press('ArrowRight')
  await page.getByRole('button',{name:'Increase Guests'}).click()
  await expect(page.getByRole('button',{name:'Increase Guests'})).toBeDisabled()
  const data = ()=>page.evaluate(()=>Object.fromEntries(new FormData(document.forms[0])))
  expect(await data()).toEqual({opacity:'41',min:'80',max:'81',guests:'3'})
  await slider('Locked').press('ArrowRight')
  await expect(slider('Locked')).toHaveValue('21')
  await expect(slider('Locked')).toHaveCSS('backdrop-filter','none')
  expect(await page.evaluate(()=>window.actions)).toEqual([22])
  await page.getByRole('button',{name:'Reset'}).click()
  await expect.poll(data).toEqual({opacity:'40',min:'20',max:'80',guests:'2'})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('range pointer input follows track direction and split actions retain keyboard focus',async ({page})=>{
  const track = page.locator('.fj-interval>div')
  const {x,y,width} = await track.boundingBox()
  const low = page.getByRole('slider',{name:'Price minimum'})
  await page.mouse.click(x,y+2)
  await expect(low).toHaveValue('0')
  await page.mouse.move(x,y+2)
  await page.mouse.down()
  await page.mouse.move(x+width*.3,y+2,{steps:8})
  await page.mouse.up()
  expect(Number(await low.inputValue())).toBeGreaterThan(22)
  await page.locator('form').evaluate(el=>el.dir='rtl')
  await page.mouse.click(x+width,y+2)
  await expect(low).toHaveValue('0')
  await expect(page.getByRole("button",{name:"Save"})).toHaveCSS("border-start-end-radius","5.6px")
  await page.getByRole('button',{name:'Save'}).click()
  const more = page.getByRole('button',{name:'More'})
  await more.press('ArrowDown')
  await expect(page.getByRole('menuitem',{name:'Send'})).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(more).toBeFocused()
  expect(await page.evaluate(()=>window.actions)).toEqual(['saved','sent'])
})

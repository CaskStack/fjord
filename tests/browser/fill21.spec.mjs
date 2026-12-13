import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

const stop = slider => slider.evaluate(el=>getComputedStyle(el).getPropertyValue('--fj-track'))

test('the invitation keeps its committed fill on release and keyboard changes', async ({page})=>{
  await page.goto('/dist/docs/index.html#controls')
  await page.getByRole('tab',{name:'Art'}).click()
  const slider = page.getByRole('slider',{name:'Sun height'})
  await expect.poll(()=>stop(slider)).toContain('68%')
  await slider.scrollIntoViewIfNeeded()
  const {x,y,width,height} = await slider.boundingBox()
  await page.mouse.click(x+width*.3,y+height/2)
  const value = Number(await slider.inputValue())
  expect(value).toBeLessThan(50)
  await expect.poll(()=>stop(slider)).toContain(value+'%')
  await slider.press('ArrowRight')
  await expect.poll(()=>stop(slider)).toContain((value+1)+'%')
})

test('a native RTL rail follows bounds and reset and releases all fill state',async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><form dir="rtl"><input type="range" min="10" max="50" value="20"></form>')
  await page.evaluate(async ()=>{
    const {mountLiquidGlass} = await import('/packages/glass/dist/index.js')
    window.handle = mountLiquidGlass(document.querySelector('input'))
  })
  const slider = page.getByRole('slider')
  await expect.poll(()=>stop(slider)).toContain('270deg,currentColor calc(25% + 8px)')
  await slider.evaluate(el=>el.max='30')
  await expect.poll(()=>stop(slider)).toContain('50%')
  await slider.press('End')
  await expect.poll(()=>stop(slider)).toContain('100%')
  await slider.evaluate(el=>el.form.reset())
  await expect.poll(()=>stop(slider)).toContain('50%')
  await slider.evaluate(el=>{
    el.dispatchEvent(new Event('input'))
    window.handle.destroy()
    el.max='50'
  })
  await slider.press('Home')
  expect(await slider.evaluate(el=>el.style.getPropertyValue('--fj-committed'))).toBe('')
})

test('controlled values override attempted changes without filling separate interval inputs',async ({page})=>{
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{resolveDir:process.cwd(),loader:'jsx',contents:`
      import {createRoot} from 'react-dom/client'
      import {Slider, RangeSlider} from '@caskstack/fjord-react'
      const root = createRoot(document.querySelector('main'))
      window.render = value=>root.render(<>
        <Slider label="Mix" value={value} onChange={()=>{}}/>
        <RangeSlider label="Interval" defaultValue={[10,70]}/>
      </>)
      window.render(30)
    `},
  })
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main></main>')
  await page.addScriptTag({content:outputFiles[0].text})
  const slider = page.getByRole('slider',{name:'Mix'})
  await expect.poll(()=>stop(slider)).toContain('30%')
  await page.evaluate(()=>window.render(75))
  await expect.poll(()=>stop(slider)).toContain('75%')
  await slider.press('End')
  await expect(slider).toHaveValue('75')
  await expect.poll(()=>stop(slider)).toContain('75%')
  await expect(page.locator('.fj-interval input[style*="--fj-committed"]')).toHaveCount(0)
  expect(await page.locator('.fj-interval span').evaluate(el=>el.style.inlineSize)).toBe('60%')
})

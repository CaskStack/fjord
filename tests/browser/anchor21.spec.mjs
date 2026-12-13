import {test, expect} from '@playwright/test'
import {build} from 'esbuild'

let fixture
test.beforeAll(async () => {
  const {outputFiles} = await build({
    bundle:true, write:false, jsx:'automatic', minify:true,
    stdin:{loader:'jsx', resolveDir:process.cwd(), contents:`
      import {createRoot} from 'react-dom/client'
      import {FjordProvider, GlassDropdown, GlassFloatingPanel, Popover} from '@caskstack/fjord-react'
      createRoot(document.querySelector('main')).render(
        <FjordProvider material="glass" data-fjord-motion="spring">
          <GlassDropdown label="Options" items={[{label:'Save',onSelect(){}}]}/>
          <GlassFloatingPanel trigger="Inspector" label="Properties">Details</GlassFloatingPanel>
          <Popover trigger="Help">Context</Popover>
        </FjordProvider>
      )
    `},
  })
  fixture = outputFiles[0].text
})

for (const rtl of [false,true]) {
  test(`pressure leaves overlays anchored within one pixel (${rtl ? 'RTL above' : 'LTR below'})`,async ({page})=>{
    await page.setViewportSize({width:1200,height:600})
    await page.goto('/packages/css/style.css')
    await page.setContent(`<!doctype html><link rel="stylesheet" href="/packages/css/style.css">
      <style>main{position:fixed;inset-inline:0;text-align:center;${rtl?'bottom':'top'}:18px}</style>
      <main dir="${rtl?'rtl':'ltr'}"></main>`)
    await page.addScriptTag({content:fixture})
    for (const name of ['Options','Inspector','Help']) {
      const trigger = page.getByRole('button',{name,exact:true})
      await trigger.hover()
      const origin = await trigger.boundingBox()
      const x = origin.x + origin.width / 2, y = origin.y + origin.height / 2
      await page.mouse.down()
      await page.mouse.move(x-32,y-12)
      await expect.poll(()=>trigger.evaluate(el=>parseFloat(getComputedStyle(el).translate))).toBeLessThan(-4)
      await page.mouse.up()
      const panel = page.locator(':popover-open')
      await expect(panel).toBeVisible()
      const check = async () => {
        const box = await panel.boundingBox()
        const drift = rtl ? box.x + box.width - origin.x - origin.width : box.x - origin.x
        const gap = rtl ? origin.y - box.y - box.height : box.y - origin.y - origin.height
        expect(Math.abs(drift)).toBeLessThanOrEqual(1)
        expect(Math.abs(gap-8)).toBeLessThanOrEqual(1)
      }
      await check()
      await expect(trigger).not.toHaveAttribute('data-fj-pulling')
      await check()
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
      await expect(panel).toHaveCount(0)
    }
  })
}

import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

let bundle
async function mount(page,{root='',attrs='',reducedMotion=false}={}) {
  bundle ??= (await build({bundle:true,write:false,jsx:'automatic',minify:true,stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client'
    import {Switch,Checkbox,HoldButton} from './packages/react/src/index.tsx'
    createRoot(document.querySelector('main')).render(<>
      <Switch label="Alerts"/><Checkbox label="Drawn" className="fj-check"/>
      <HoldButton holdMs={2000} onConfirm={()=>{}}>Hold to delete</HoldButton>
    </>)
  `}})).outputFiles[0].text
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html lang="en" '+root+'><title>t</title><link rel="stylesheet" href="/packages/css/style.css"><body><main '+attrs+'></main></body></html>')
  await page.addScriptTag({content:bundle})
  await expect(page.getByRole('switch')).toBeVisible()
}
async function pressedThumb(page) {
  const sw=page.getByRole('switch')
  const box=await sw.boundingBox()
  await page.mouse.move(box.x+5,box.y+5)
  await page.mouse.down()
  await page.waitForTimeout(400)
  const transform=await sw.evaluate(el=>getComputedStyle(el,'::before').transform)
  await page.mouse.up()
  return transform
}
const checkStyle=page=>page.locator('input.fj-check').evaluate(el=>({
  radius:getComputedStyle(el).borderRadius, mask:getComputedStyle(el,'::before').maskImage}))

// README: "Set data-fjord-material on the page root, on a section or on a single control."
test('glass on <html> keeps its own switch thumb and checkbox, like glass on a section',async ({page})=>{
  await mount(page,{attrs:'data-fjord-material="glass"'})
  const sectionThumb=await pressedThumb(page)
  const sectionCheck=await checkStyle(page)
  await mount(page,{root:'data-fjord-material="glass"'})
  expect.soft(await pressedThumb(page),'micro switch stretch overrides the glass thumb when glass is set on <html>').toBe(sectionThumb)
  expect.soft(await checkStyle(page),'micro drawn check overrides the glass checkbox when glass is set on <html>').toEqual(sectionCheck)
})

test('under reduced motion a fresh hold does not show the fill as already complete',async ({page})=>{
  await mount(page,{reducedMotion:true})
  const button=page.getByRole('button',{name:'Hold to delete'})
  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveAttribute('data-state','holding')
  await page.waitForTimeout(100)
  const clip=await button.locator('.fj-hold-fill').evaluate(el=>getComputedStyle(el).clipPath)
  await page.mouse.up()
  expect(clip,'5% into a 2s hold the fill reads as 100% done').not.toBe('inset(0px)')
})

test('Escape on an untouched SlideToConfirm still closes the modal dialog around it',async ({page})=>{
  const code=(await build({bundle:true,write:false,jsx:'automatic',minify:true,stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client'
    import {SlideToConfirm} from './packages/react/src/index.tsx'
    createRoot(document.querySelector('#d')).render(<SlideToConfirm label="Slide to send" onConfirm={()=>{}}/>)
  `}})).outputFiles[0].text
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html lang="en"><title>t</title><link rel="stylesheet" href="/packages/css/style.css"><body><dialog id="d" style="width:320px"></dialog></body></html>')
  await page.addScriptTag({content:code})
  await page.evaluate(()=>document.querySelector('#d').showModal())
  const thumb=page.getByRole('slider',{name:'Slide to send'})
  await thumb.focus()
  await expect(thumb).toHaveAttribute('aria-valuenow','0')
  await page.keyboard.press('Escape')
  await expect(page.locator('#d'),'Escape is swallowed at 0%, so the dialog cannot be dismissed from the slider').not.toHaveAttribute('open','')
})

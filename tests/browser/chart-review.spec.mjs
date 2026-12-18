import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

const months = ['Jan','Feb','Mar','Apr','May','Jun']
const three = [
  {name:'Tasting room',values:[58,76,65,112,107,139]},
  {name:'Online',values:[82,70,103,86,118,96]},
  {name:'Club',values:[40,52,61,58,70,75]},
]
const config = kind => ({kind,title:'Orders',labels:months,series:three})

async function mount(page,props) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {Chart} from './packages/charts/src/index.tsx'
      createRoot(document.querySelector('main')).render(<Chart {...window.chartProps}/>)
    `}
  })
  await page.setViewportSize({width:720,height:900})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html><link rel="stylesheet" href="/packages/css/style.css"><main></main>')
  await page.evaluate(props=>{ window.chartProps = props },props)
  await page.addScriptTag({content:outputFiles[0].text})
  await page.locator('main figure svg').first().waitFor()
  await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()))
}

// Effective opacity of the leaving series' marks: the product of every ancestor opacity up to the svg.
const leavingOpacity = () => {
  const ghost = document.querySelector('svg .fj-chart-ghost')
  if (!ghost) return null
  const mark = ghost.querySelector('rect,path')
  let o = 1
  for (let n = mark; n && n.tagName !== 'svg'; n = n.parentElement) o *= Number(getComputedStyle(n).opacity)
  return o
}

for (const kind of ['grouped-bar','area']) {
  test(`${kind}: a series hidden, shown again and hidden again still fades out from full strength`,async ({page})=>{
    await mount(page,{config:config(kind)})
    const probe = () => page.evaluate(async fn=>{
      [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Online')).click()
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      // Pin every running transition inside the copy to the same moment, so both probes compare
      // like with like instead of depending on whether a frame landed before the first tick.
      document.querySelector('svg .fj-chart-ghost')?.getAnimations({subtree:true}).forEach(a=>{ a.pause(); a.currentTime = 40 })
      return {opacity:new Function('return ('+fn+')()')(),returnTag:!!document.querySelector('svg .fj-chart-ghost g[data-fj-return]')}
    },leavingOpacity.toString())
    // Control: the very first hide, measured the same way.
    const control = await probe()
    expect(control.opacity).toBeGreaterThan(0)
    expect(control.returnTag).toBe(false)
    await page.waitForTimeout(400)
    await page.getByRole('button',{name:'Online'}).click()
    await page.waitForTimeout(400)
    await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()))
    const again = await probe()
    // The ghost copy inherits data-fj-return from the earlier show, so its inner group
    // also runs the @starting-style fade-in (0 -> 1) while the outer copy fades 1 -> 0.
    expect(again.opacity).not.toBeNull()
    // Measured at the same moment, the second fade should be about as visible as the first.
    expect(again.opacity).toBeGreaterThan(control.opacity * .75)
    expect(again.returnTag).toBe(false)
  })
}

test('hiding a second series during the first fade keeps the first one fading instead of dropping it',async ({page})=>{
  await mount(page,{config:config('grouped-bar')})
  const seen = await page.evaluate(async ()=>{
    const click = name => [...document.querySelectorAll('button')].find(b=>b.textContent.includes(name)).click()
    click('Online')
    await new Promise(r=>setTimeout(r,60))
    const online = () => document.querySelectorAll('svg .fj-chart-ghost [fill="#cb571b"]').length
    const before = online()
    click('Club')
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return {before,after:online()}
  })
  expect(seen.before).toBeGreaterThan(0)
  // The Online copy vanishes the instant Club is hidden.
  expect(seen.after).toBeGreaterThan(0)
})


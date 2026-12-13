import {test, expect} from '@playwright/test'

test('individual controls sample their own region and preserve native interaction', async ({page}) => {
  await page.goto('/packages/css/style.css')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async () => {
    const { mountGlassControl } = await import('/packages/glass/dist/index.js')
    document.body.innerHTML = `<style>
      canvas, button, label { position:absolute; }
      #scene {left:0;top:0}
      button,label {display:flex; align-items:center; width:100px;height:60px; border-radius:30px;box-sizing:border-box}
      button {left:10px;top:10px} label {left:160px;top:110px}
    </style><canvas id="scene" width="300" height="200"></canvas>
    <button type="button">Save</button><label><input type="checkbox" role="switch">Alerts</label>`
    const source = document.querySelector('#scene')
    const ctx = source.getContext('2d')
    ctx.fillStyle = '#cc0011'
    ctx.fillRect(0,0,150,100)
    ctx.fillStyle = '#22dd88'
    ctx.fillRect(150,100,150,100)
    const button = document.querySelector('button')
    button.onclick = () => button.setAttribute('aria-pressed','true')
    const elements = [button,document.querySelector('label')]
    const lenses = elements.map(el=>mountGlassControl(el,source,{highlight:0}))
    window.sample = () => lenses.map((lens,i) => {
      lens.refresh()
      const gl = elements[i].querySelector('canvas').getContext('webgl2')
      const rgba = new Uint8Array(4)
      gl.readPixels(Math.floor(gl.drawingBufferWidth/2), Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      return [lens.active, ...rgba]
    })
    window.lenses = lenses
    window.replaceLens = () => mountGlassControl(button,source)
  })
  expect(await page.evaluate(()=>window.sample())).toEqual([[true,204,0,17,255],[true,34,221,136,255]])
  const save = page.getByRole('button',{name:'Save'})
  await save.click()
  await expect(save).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('switch',{name:'Alerts'})).toBeChecked()
  expect(await page.evaluate(()=>{
    const ctx=document.querySelector('#scene').getContext('2d')
    ctx.fillStyle='#0011ff'
    ctx.fillRect(0,0,300,200)
    return window.sample()
  })).toEqual([[true,0,17,255,255],[true,0,17,255,255]])
  expect(await page.evaluate(()=>{
    const next=window.replaceLens()
    const state=[window.lenses[0].active,next.active,document.querySelectorAll('button canvas').length]
    for (const handle of [...window.lenses,next]) { handle.destroy(); handle.destroy() }
    return state
  })).toEqual([false,true,1])
  await expect(page.locator('.fj-glass-refraction')).toHaveCount(0)
  await expect(page.getByRole('switch')).toBeChecked()
})

test('controls use their CSS fallback when WebGL is unavailable or contrast increases', async ({page}) => {
  await page.goto('/packages/css/style.css')
  expect(await page.evaluate(async () => {
    const { mountGlassControl } = await import('/packages/glass/dist/index.js')
    const host = document.createElement('button')
    host.textContent = 'Save'
    document.body.append(host)
    const source = document.createElement('canvas')
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = () => null
    const failed = mountGlassControl(host,source)
    HTMLCanvasElement.prototype.getContext = original
    const fallback = [failed.active,host.childElementCount,host.style.position,host.style.isolation]
    window.handle = mountGlassControl(host,source)
    return [...fallback,window.handle.active]
  })).toEqual([false,0,'','',true])
  await page.emulateMedia({forcedColors:'active'})
  await expect(page.locator('.fj-glass-refraction')).toHaveCount(0)
  expect(await page.evaluate(()=>window.handle.active)).toBe(false)
})

test('a glass rim bends both edges inward while preserving the center', async ({page}) => {
  await page.goto('/packages/css/style.css')
  const [left,middle,right] = await page.evaluate(async () => {
    const {mountGlassControl} = await import('/packages/glass/dist/index.js')
    document.body.innerHTML = '<canvas width="200" height="60"></canvas><button>Save</button>'
    const [scene,host] = document.body.children
    for (const el of [scene,host]) el.style.cssText = 'position:absolute;left:0;top:0;width:200px;height:60px;border-radius:30px;border:none;padding:0'
    const ctx = scene.getContext('2d')
    for(let x=0;x<200;x++){
      ctx.fillStyle = 'rgb('+x+',0,0)'
      ctx.fillRect(x,0,1,60)
    }
    const lens = mountGlassControl(host,scene,{highlight:0})
    lens.refresh()
    const gl = host.querySelector('canvas').getContext('webgl2')
    const samples = [0.01,0.5,0.99].map(fraction=>{
      const pixel = new Uint8Array(4)
      gl.readPixels(Math.floor(fraction*gl.drawingBufferWidth),Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return pixel[0]
    })
    lens.destroy()
    return samples
  })
  expect(left).toBeGreaterThan(12)
  expect(Math.abs(middle-100)).toBeLessThan(3)
  expect(right).toBeLessThan(188)
  expect(Math.abs(left+right-199)).toBeLessThan(4)
})

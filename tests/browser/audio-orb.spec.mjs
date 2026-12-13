import { test, expect } from '@playwright/test'

test('nebula renders a distinct refractive core and respects reduced motion',async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/packages/css/style.css')
  const result = await page.evaluate(async () => {
    const {mountOrb,mountWebGLOrb,bindOrbAudio} = await import('/packages/orbs/dist/index.js')
    const orb = mountOrb(document.body,{appearance:'nebula',state:'speaking',amplitude:.12})
    orb.element.style.cssText += ';display:block;width:96px;height:96px;position:relative'
    const gpu = mountWebGLOrb(orb.element)
    const canvas = orb.element.querySelector('canvas')
    const gl = canvas.getContext('webgl2')
    function read() {
      const bytes = new Uint8Array(4)
      gl.readPixels(48,48,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      return bytes.join(',')
    }
    const nebula = read()
    orb.update({amplitude:1})
    await Promise.resolve()
    const frozen = read()
    orb.update({appearance:'aurora'})
    await Promise.resolve()
    const aurora = read()
    let reads = 0
    const link = bindOrbAudio(orb.element,{fftSize:32,getFloatTimeDomainData(){reads++}})
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    link.destroy()
    gpu.destroy()
    gpu.destroy()
    const snapshot = {nebula,frozen,aurora,reads,canvas:canvas.isConnected,status:orb.element.textContent}
    orb.destroy()
    return snapshot
  })
  expect(result.nebula).not.toBe(result.aurora)
  expect(result.frozen).toBe(result.nebula)
  expect(result.reads).toBe(0)
  expect(result.canvas).toBe(false)
  expect(result.status).toBe('Speaking')
})

test('an actual Web Audio signal drives the orb without taking ownership of the audio graph',async ({page}) => {
  await page.goto('/packages/css/style.css')
  await page.evaluate(async () => {
    const {mountOrb,bindOrbAudio} = await import('/packages/orbs/dist/index.js')
    const button = document.body.appendChild(document.createElement('button'))
    button.textContent = 'Start test tone'
    button.onclick = async () => {
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      const sine = ctx.createOscillator()
      const mute = ctx.createGain()
      mute.gain.value = 0
      sine.connect(analyser).connect(mute).connect(ctx.destination)
      sine.start()
      await ctx.resume()
      const orb = mountOrb(document.body,{state:'listening',appearance:'nebula',amplitude:.1})
      orb.element.style.cssText += ';display:block;width:64px;height:64px'
      const audio = bindOrbAudio(orb.element,analyser)
      window.session = {ctx,sine,orb,audio}
    }
  })
  await page.getByRole('button',{name:'Start test tone'}).click()
  const level = () => page.evaluate(()=>Number(window.session?.orb.element.style.getPropertyValue('--fj-amplitude')))
  await expect.poll(level).toBeGreaterThan(.5)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(level).toBe(.1)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect.poll(level).toBeGreaterThan(.5)
  expect(await page.evaluate(async () => {
    const {audio,orb,ctx,sine} = window.session
    audio.destroy()
    const result = [ctx.state,orb.element.textContent,orb.element.style.getPropertyValue('--fj-amplitude')]
    sine.stop()
    await ctx.close()
    orb.destroy()
    return result
  })).toEqual(['running','Listening','0.1'])
})

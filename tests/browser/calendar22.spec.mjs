import { test, expect } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Scheduler } from '@caskstack/fjord-react'

const aligned = rail => rail.evaluate(el=>{
  const lens = getComputedStyle(el,'::after')
  const target = el.querySelector('[aria-pressed=true]').getBoundingClientRect()
  const box = el.getBoundingClientRect()
  return Math.max(
    Math.abs(parseFloat(lens.left) - (target.left - box.left - el.clientLeft)),
    Math.abs(parseFloat(lens.top) - (target.top - box.top - el.clientTop)),
    Math.abs(parseFloat(lens.width) - target.width),
    Math.abs(parseFloat(lens.height) - target.height),
  )
})

test('calendar view lens follows real selection and leaves the date grid unfiltered',async ({page})=>{
  await page.goto('/dist/docs/index.html#schedule')
  const rail = page.locator('.fj-scheduler>.fj-cal-actions.fj-pane')
  await expect.poll(()=>aligned(rail)).toBeLessThan(1)
  await expect(rail.locator('[aria-pressed=true]')).toHaveCSS('text-decoration-line','underline')
  await expect(rail.locator('[aria-pressed=true]')).toHaveCSS('color',await rail.evaluate(el=>getComputedStyle(el).color))
  await rail.evaluate(el=>el.addEventListener('transitionrun',e=>{
    if(e.pseudoElement==='::after' && e.propertyName==='left') el.dataset.moved='true'
  }))
  const month = rail.getByRole('button',{name:'Month',exact:true})
  await month.press('Enter')
  await expect(month).toHaveAttribute('aria-pressed','true')
  await expect(rail).toHaveAttribute('data-moved','true')
  await expect.poll(()=>aligned(rail)).toBeLessThan(1)
  await expect(page.locator('.fj-cal-days button').first()).toHaveCSS('backdrop-filter','none')
  await page.setViewportSize({width:320,height:800})
  await rail.evaluate(el=>el.dir='rtl')
  await rail.getByRole('button',{name:'Agenda',exact:true}).click()
  await expect.poll(()=>aligned(rail)).toBeLessThan(1)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('wrapped calendar lens handles RTL and keeps static selections in fallback states',async ({page})=>{
  const markup = renderToStaticMarkup(createElement(Scheduler,{defaultDate:'2026-12-31',defaultView:'agenda'}))
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><link rel="stylesheet" href="/packages/css/style.css">
    <main style="width:165px" dir="rtl" data-fjord-mode="dark" data-fjord-material="glass">${markup}</main>`)
  const rail = page.locator('.fj-cal-actions.fj-pane')
  const selected = rail.locator('[aria-pressed=true]')
  const lens = ()=>rail.evaluate(el=>getComputedStyle(el,'::after').content)
  await expect.poll(()=>aligned(rail)).toBeLessThan(1)
  expect(await selected.evaluate(el=>el.offsetTop>el.parentElement.firstElementChild.offsetTop)).toBe(true)
  await selected.evaluate(el=>el.disabled=true)
  await expect.poll(lens).toBe('none')
  await selected.evaluate(el=>el.disabled=false)
  for(const [name,value] of [['motion','none'],['material','solid'],['preset','contrast']]){
    await page.locator('main').evaluate((el,[key,v])=>el.setAttribute('data-fjord-'+key,v),[name,value])
    await expect.poll(lens).toBe('none')
    await expect(selected).toHaveCSS('background-color',/^rgb\(/)
    await page.locator('main').evaluate((el,key)=>el.removeAttribute('data-fjord-'+key),name)
    await page.locator('main').evaluate(el=>el.dataset.fjordMaterial='glass')
    await expect.poll(()=>aligned(rail)).toBeLessThan(1)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(lens).toBe('none')
  await expect(selected).toHaveAttribute('aria-pressed','true')
})

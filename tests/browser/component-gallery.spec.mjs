import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const url='/dist/components/'
const {components}=JSON.parse(readFileSync('dist/registry.json','utf8'))

test('every catalog entry opens a rendered example and matching source',async ({page})=>{
  test.setTimeout(90000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  // Vue reports an example that throws while rendering to the console. Software GL performance
  // notices from the ambient shader come from the driver, not the page, so they are not errors.
  page.on('console',message=>{ if(/^(error|warning)$/.test(message.type()) && !/Failed to load resource|GL Driver Message \(OpenGL, Performance/.test(message.text())) errors.push(message.text()) })
  await page.goto(url)
  await expect(page.locator('.tile')).toHaveCount(components.length)
  for(const {name,group} of components){
    await page.evaluate(name=>location.hash='/'+name,name)
    await expect(page.locator('.full[data-demo="'+name+'"] .sample > *').first()).toBeAttached()
    await expect(page.locator('.snippet code').last()).toContainText(group==='Vue'?'<template>':'function Example()')
  }
  expect(errors).toEqual([])
})

test('play the showcase, change the glass, filter, save and reuse a component',async ({page})=>{
  await page.goto(url)
  await page.getByLabel('Play',{exact:true}).click()
  await page.getByLabel('Pause',{exact:true}).click()
  await page.getByLabel('Next track').click()
  await expect(page.locator('.track')).toContainText('Midnight Sun')
  await page.getByText('Insights',{exact:true}).click()
  await page.getByRole('radio',{name:'30D'}).press('Space')
  await expect(page.locator('.insight')).toContainText('48,291')
  await page.getByText('Settings',{exact:true}).click()
  await page.locator('.adjust input[type=range]').press('ArrowRight')
  await expect(page.locator('.adjust')).toContainText('19px')
  await page.keyboard.press('/')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('glass switch')
  await page.getByLabel('Save GlassSwitch',{exact:true}).click()
  await page.getByLabel('Explore GlassSwitch').click()
  const control=page.locator('.full').getByRole('switch')
  await control.press('Space')
  await expect(control).not.toBeChecked()
  await page.getByLabel('Material',{exact:true}).selectOption('solid')
  await expect(page.locator('.snippet code').last()).toContainText('data-fjord-material="solid"')
  await page.getByLabel('Reset preview').click()
  await expect(control).toBeChecked()
  await page.getByRole('button',{name:'All components',exact:true}).click()
  await expect(page.getByRole('searchbox')).toHaveValue('glass switch')
  await page.reload()
  await page.locator('.saved').click()
  await expect(page.locator('.tile')).toHaveCount(1)
})

test('phone gallery has no page overflow and supports Vue interactions',async ({page})=>{
  await page.setViewportSize({width:360,height:820})
  await page.goto(url)
  await expect(page.locator('.tile')).toHaveCount(components.length)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
  await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')})
  expect(await page.evaluate(async()=> (await window.axe.run()).violations.map(v=>v.id))).toEqual([])
  await page.getByLabel('Category',{exact:true}).selectOption('Vue')
  await page.getByLabel('Explore Vue.FjordButton').click()
  await page.locator('.full button').click()
  await expect(page.locator('.full button')).toHaveText('Saved')
})

test('preview toolbar sizing stays separate from form controls',async ({page})=>{
  await page.goto(url+'#/SmartForm')
  const submit=page.locator('.full').getByRole('button',{name:'Submit'})
  await expect(submit).toBeVisible()
  expect(await submit.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true)
})

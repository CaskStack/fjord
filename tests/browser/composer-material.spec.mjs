import { test, expect } from '@playwright/test'
import { build } from 'esbuild'

const {outputFiles} = await build({
  bundle:true, write:false, minify:true, jsx:'automatic',
  stdin:{resolveDir:process.cwd(), loader:'jsx',contents:`
    import {createRoot} from 'react-dom/client'
    import {RichTextEditor,FileUpload} from '@caskstack/fjord-react'
    const root = createRoot(document.querySelector('main'))
    window.update = (material) => root.render(<form>
      <RichTextEditor material={material} name="body" label="Message"/>
      <FileUpload material={material} name="attachment" label="Attachments" accept=".pdf" />
      <RichTextEditor material="solid" readOnly label="Preview" defaultValue="Draft"/>
    </form>)
    window.update('frosted')
  `},
})

test.use({viewport:{width:320,height:700}})

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><html data-fjord-mode="light"><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-material="glass"></main></html>')
  await page.addScriptTag({content:outputFiles[0].text})
})

test('editor and file picker keep form data through material and contrast changes', async ({page})=>{
  const editor = page.getByRole('textbox',{name:'Message'})
  const upload = page.getByLabel('Attachments')
  const panes = [page.locator('.fj-editor-frame').first(),page.locator('.fj-upload-zone')]
  for (const pane of panes) await expect(pane).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(page.locator('.fj-editor-frame').last()).toHaveCSS('backdrop-filter','none')
  await editor.fill('New arrivals')
  await editor.press('Control+a')
  await page.getByRole('button',{name:'Bold'}).click()
  await upload.setInputFiles({name:'wine.pdf',mimeType:'application/pdf',buffer:Buffer.from('sample')})
  await page.evaluate(()=>window.update(undefined))
  for (const pane of panes) await expect(pane).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  for (const pane of panes) await expect(pane).toHaveCSS('backdrop-filter','none')
  expect(await page.locator('form').evaluate(el=>{
    const data = new FormData(el)
    return [data.get('body'),data.get('attachment').name]
  })).toEqual(['<strong>New arrivals</strong>','wine.pdf'])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
})

test('formatting follows RTL and invalid uploads keep a visible error',async ({page})=>{
  await page.locator('main').evaluate(el=>el.dir='rtl')
  await page.getByRole('button',{name:'Bold'}).press('ArrowLeft')
  await expect(page.getByRole('button',{name:'Italic'})).toBeFocused()
  await page.getByLabel('Attachments').setInputFiles({name:'wine.txt',mimeType:'text/plain',buffer:Buffer.from('sample')})
  await expect(page.getByRole('alert')).toContainText('wine.txt')
  await expect(page.locator('.fj-upload-zone')).toHaveCSS('border-top-color','rgb(180, 35, 60)')
  await page.emulateMedia({contrast:'more'})
  await expect(page.locator('.fj-upload-zone')).toHaveCSS('backdrop-filter','none')
  await expect(page.locator('.fj-editor-frame').first()).toHaveCSS('backdrop-filter','none')
})

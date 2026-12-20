import {build} from 'esbuild'

export async function mount(page, contents, origin = false) {
  // Device storage needs a real origin, not about:blank.
  if (origin) {
    await page.route('**/test-host',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto('/test-host')
  }
  const {outputFiles} = await build({bundle:true, write:false, jsx:'automatic', stdin:{
    loader:'jsx', resolveDir:process.cwd(), contents,
  }})
  await page.setContent('<!doctype html><main></main>')
  await page.addScriptTag({content:outputFiles[0].text})
}

export const react = `
  import {createRoot} from 'react-dom/client'
  const root = createRoot(document.querySelector('main'))
`

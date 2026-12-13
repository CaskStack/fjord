import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'

const options = { bundle: true, minify: true, jsx: 'automatic', legalComments: 'inline' }
await build({...options, entryPoints:['examples/catalog.jsx'], outfile:'examples/dist/catalog.js'})
const {outputFiles} = await build({
  ...options, entryPoints: ['examples/site.js'], write: false
})
let html = await readFile('examples/index.html', 'utf8')
for (const path of ['../packages/css/style.css', './site.css', './catalog.css', './activity.css']) {
  const result = await build({...options, entryPoints:['examples/'+path], write:false})
  html = html.replace(`<link rel="stylesheet" href="${path}">`, () => `<style>${result.outputFiles[0].text}</style>`)
}
for (const [path,js] of [['site.js', outputFiles[0].text], ['dist/catalog.js', await readFile('examples/dist/catalog.js','utf8')]]) {
  html = html.replace(`<script type="module" src="./${path}"></script>`, () => `<script type="module">${js}</script>`)
}
await mkdir('dist', {recursive:true})
await writeFile('dist/index.html', html)

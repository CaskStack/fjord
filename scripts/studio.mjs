import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'

const {outputFiles} = await build({
  entryPoints: ['examples/site.js'], bundle: true, write: false, minify: true
})
let html = await readFile('examples/index.html', 'utf8')
for (const path of ['../packages/css/style.css', './site.css']) {
  const css = await readFile('examples/' + path, 'utf8')
  html = html.replace(`<link rel="stylesheet" href="${path}">`, () => `<style>${css}</style>`)
}
html = html.replace('<script type="module" src="./site.js"></script>',
  () => `<script type="module">${outputFiles[0].text}</script>`)
await mkdir('dist', {recursive:true})
await writeFile('dist/index.html', html)

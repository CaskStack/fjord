import { gunzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'

const options = { charset: 'utf8', bundle: true, minify: true, jsx: 'automatic', legalComments: 'inline' }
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
await copyFile('examples/fjord-og.jpg', 'dist/fjord-og.jpg')

// Keep the docs independently downloadable, like the Studio.
const docs = await build({...options, entryPoints: ['examples/docs/app.jsx'], write:false})
const styles = await Promise.all(['packages/css/style.css', 'examples/docs/docs.css', 'examples/docs/theme.css', 'examples/docs/glass-designer.css', 'examples/docs/playground.css', 'examples/docs/controls.css', 'examples/docs/schedule.css','examples/docs/orb-designer.css'].map(
  async path => (await build({...options,entryPoints:[path],write:false})).outputFiles[0].text
))
await mkdir('dist/docs', {recursive:true})
await writeFile('dist/docs/index.html', `<!doctype html>
<html lang="en" data-fjord-mode="light"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fjord UI · Documentation</title><style>${styles.join('\n')}</style></head>
<body><div id="docs"></div><script type="module">${docs.outputFiles[0].text}</script></body></html>`)

// Bundle a self-contained, version-addressable manual alongside the current one.
const {version} = JSON.parse(await readFile('packages/react/package.json','utf8'))
await mkdir('dist/docs/'+version,{recursive:true})
await copyFile('dist/docs/index.html','dist/docs/'+version+'/index.html')

// Preserve the manual linked from the first stable GitHub release.
for (const previous of ['1.0.0','1.0.1','1.0.2','1.0.3','1.0.4','1.1.0']) {
  await mkdir(`dist/docs/${previous}`,{recursive:true})
  await writeFile(`dist/docs/${previous}/index.html`,gunzipSync(await readFile(`examples/docs/archive/${previous}.html.gz`)))
}

// A separately downloadable, framework-free demo.
const lab = await build({...options, entryPoints:['examples/lab/main.js'],write:false})
const labStyles = await build({...options,entryPoints:['examples/lab/lab.css'],write:false})
const shell = await readFile('examples/lab/index.html','utf8')
await mkdir('dist/lab',{recursive:true})
await writeFile('dist/lab/index.html',shell
  .replace('<link rel="stylesheet" href="lab.css">',()=>'<style>'+labStyles.outputFiles[0].text+'</style>')
  .replace('<script type="module" src="main.js"></script>',()=>'<script type="module">'+lab.outputFiles[0].text+'</script>'))

import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'

// Publish card metadata in the first HTML response, before the inline CSS.
// Keep the original image path available for previously shared links.
const site = 'https://caskstack.github.io/fjord/'
const image = await readFile('examples/fjord-og.jpg')
const asset = 'fjord-og-' + createHash('sha256').update(image).digest('hex').slice(0,12) + '.jpg'
const alt = 'Fjord UI by CaskStack. A green glass switch refracts a blue fjord beneath the northern lights.'
function card(page, path, title, description) {
  const tags = [
    `<link rel="canonical" href="${site+path}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Fjord UI">',
    `<meta property="og:url" content="${site+path}">`,
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
  ]
  for (const [key,value] of Object.entries({title,description,image:site+asset,'image:alt':alt})) {
    tags.push(`<meta property="og:${key}" content="${value}">`,`<meta name="twitter:${key}" content="${value}">`)
  }
  // A future archived manual may already contain a preview from an earlier build.
  const block = '<!-- fjord-card -->\n'+tags.join('\n')+'\n<!-- /fjord-card -->'
  if (page.includes('<!-- fjord-card -->')) {
    return page.replace(/<!-- fjord-card -->[\s\S]*?<!-- \/fjord-card -->/,()=>block)
  }
  return page.replace('</title>',()=>'</title>\n'+block+'\n')
}

const options = { charset: 'utf8', bundle: true, minify: true, jsx: 'automatic', legalComments: 'inline' }
// Bundle the same editable JSX and CSS used by Studio for offline copying.
const catalogBundle=await build({...options, entryPoints:['examples/catalog.jsx'], write:false,
  define:{
    BLOCK_SOURCE:JSON.stringify(await readFile('packages/cli/starters/report.tsx','utf8')),
    REPORT_JSX:JSON.stringify(await readFile('examples/report-motion.jsx','utf8')),
    REPORT_CSS:JSON.stringify(await readFile('examples/report-motion.css','utf8')),
  },
})
const catalogScript=catalogBundle.outputFiles[0].text
await mkdir('examples/dist',{recursive:true})
await writeFile('examples/dist/catalog.js',catalogScript.replaceAll('./assistant/', '../dist/assistant/'))
const {outputFiles} = await build({
  ...options, entryPoints: ['examples/site.js'], write: false
})
let html = await readFile('examples/index.html', 'utf8')
for (const path of ['../packages/css/style.css', './site.css', './catalog.css', './activity.css']) {
  const result = await build({...options, entryPoints:['examples/'+path], write:false})
  html = html.replace(`<link rel="stylesheet" href="${path}">`, () => `<style>${result.outputFiles[0].text}</style>`)
}
for (const [path,js] of [['site.js', outputFiles[0].text], ['dist/catalog.js', catalogScript]]) {
  html = html.replace(`<script type="module" src="./${path}"></script>`, () => `<script type="module">${js}</script>`)
}
await mkdir('dist', {recursive:true})
await writeFile('dist/index.html', card(html,'','Fjord UI · Open-source design system by CaskStack',
  'Try Liquid Glass controls, customize animated orbs and build interfaces with React, CSS and JavaScript.'))
await writeFile('dist/'+asset,image)
await copyFile('examples/fjord-og.jpg', 'dist/fjord-og.jpg')

// Keep the docs independently downloadable, like the Studio.
const docs = await build({...options, entryPoints: ['examples/docs/app.jsx'], write:false})
const styles = await Promise.all(['packages/css/style.css', 'examples/docs/docs.css', 'examples/docs/theme.css', 'examples/docs/glass-designer.css', 'examples/docs/playground.css', 'examples/docs/controls.css', 'examples/docs/schedule.css','examples/docs/orb-designer.css'].map(
  async path => (await build({...options,entryPoints:[path],write:false})).outputFiles[0].text
))
await mkdir('dist/docs', {recursive:true})
const manual = (page,path='docs/') => card(page,path,'Fjord UI · Documentation',
  'Explore Liquid Glass controls, interactive examples and integration guides for Fjord UI.')
await writeFile('dist/docs/index.html', manual(`<!doctype html>
<html lang="en" data-fjord-mode="light"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fjord UI · Documentation</title><style>${styles.join('\n')}</style></head>
<body><div id="docs"></div><script type="module">${docs.outputFiles[0].text}</script></body></html>`))

// Bundle a self-contained, version-addressable manual alongside the current one.
const {version} = JSON.parse(await readFile('packages/react/package.json','utf8'))
await mkdir('dist/docs/'+version,{recursive:true})
await copyFile('dist/docs/index.html','dist/docs/'+version+'/index.html')

// Preserve the manual linked from the first stable GitHub release.
for (const previous of ['1.0.0','1.0.1','1.0.2','1.0.3','1.0.4','1.1.0','1.1.1','1.2.0','1.3.0','2.0.0','2.1.0','2.2.0','2.2.1','2.3.0','2.4.0','2.5.0','2.5.1']) {
  await mkdir(`dist/docs/${previous}`,{recursive:true})
  const archived = gunzipSync(await readFile(`examples/docs/archive/${previous}.html.gz`)).toString()
  await writeFile(`dist/docs/${previous}/index.html`,manual(archived,`docs/${previous}/`))
}

// A separately downloadable, framework-free demo.
const lab = await build({...options, entryPoints:['examples/lab/main.js'],write:false})
const labStyles = await build({...options,entryPoints:['examples/lab/lab.css'],write:false})
const shell = card(await readFile('examples/lab/index.html','utf8'),'lab/','Fjord UI · Controls lab',
  'Try interactive glass switches, sliders and buttons against a changing landscape.')
await mkdir('dist/lab',{recursive:true})
await writeFile('dist/lab/index.html',shell
  .replace('<link rel="stylesheet" href="lab.css">',()=>'<style>'+labStyles.outputFiles[0].text+'</style>')
  .replace('<script type="module" src="main.js"></script>',()=>'<script type="module">'+lab.outputFiles[0].text+'</script>'))

// The Vue example has its own entry so React users never download both runtimes.
await mkdir('dist/vue',{recursive:true})
await build({...options, entryPoints:['examples/vue/main.js'], outfile:'dist/vue/main.js',
  format:'esm', define:{__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'}})
await copyFile('examples/vue/index.html','dist/vue/index.html')

// Each standalone report runs offline with just its own framework.
const assistantShell=await readFile('examples/assistant/index.html','utf8')
const assistantStyles=await Promise.all(['packages/css/style.css','examples/assistant/assistant.css'].map(async file=>
  (await build({...options,entryPoints:[file],write:false})).outputFiles[0].text))
for(const [framework,entry] of [['React','react.jsx'],['Vue','vue.js']]) {
  const dir='dist/assistant/'+framework.toLowerCase()
  const bundle=await build({...options,entryPoints:['examples/assistant/'+entry],write:false,format:'esm',
    define:{__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'}})
  await mkdir(dir,{recursive:true})
  await writeFile(dir+'/index.html',assistantShell.replaceAll('FRAMEWORK',framework)
    .replace('STYLES',()=>assistantStyles.join('\n')).replace('SCRIPT',()=>bundle.outputFiles[0].text))
}

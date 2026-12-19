import {readFile} from 'node:fs/promises'

const document = entry => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fjord starter</title>
  <link rel="stylesheet" href="./fjord.css">
  <style>body{margin:0;padding:1rem;min-height:100vh;box-sizing:border-box;font:1rem/1.5 system-ui}</style>
</head>
<body data-fjord-material="glass" data-fjord-background="aurora">
  <div id="app"></div>
  <script type="module" src="./${entry}"></script>
</body>
</html>
`

export function project(mode, dependency) {
  const react = mode === 'workspace'
  const nuxt = mode === 'nuxt'
  const build = nuxt ? 'nuxt' : 'vite'
  const manifest = {
    name:'fjord-' + mode + '-starter', private:true, type:'module',
    scripts:{dev:build + ' dev',build:build + ' build',preview:build + ' preview'},
    dependencies:react ? {react:'^19.0.0','react-dom':'^19.0.0'} : {vue:'^3.5.0'},
    devDependencies:nuxt ? {nuxt:'^4.0.0'} : react ? {vite:'^7.0.0'} : {vite:'^7.0.0','@vitejs/plugin-vue':'^6.0.0'},
  }
  for (const name of react ? ['react','charts','workspace'] : ['dom','vue']) {
    manifest.dependencies['@caskstack/fjord-'+name] = dependency(name)
  }
  const files = {'package.json':JSON.stringify(manifest,null,2)+'\n'}
  if (react) return {...files, 'index.html':document('app.jsx'), 'app.jsx':readFile(new URL('workspace.jsx',import.meta.url)),
    'report.tsx':readFile(new URL('report.tsx',import.meta.url))}
  files['app.vue'] = readFile(new URL('app.vue',import.meta.url))
  if (nuxt) return {...files,
    'nuxt.config.ts':`export default defineNuxtConfig({
  srcDir: '.',
  compatibilityDate: '2025-07-15',
  css: ['~/fjord.css'],
  plugins: ['~/fjord-plugin'],
  app: {head: {title: 'Fjord starter', htmlAttrs: {lang: 'en'}}},
})
`,
    'fjord-plugin.ts':`import {fjordNuxtPlugin} from '@caskstack/fjord-vue'
export default defineNuxtPlugin(app => fjordNuxtPlugin(app))
`,
  }
  return {...files, 'index.html':document('main.js'),
    'main.js':`import {createApp} from 'vue'
import {FjordPlugin} from '@caskstack/fjord-vue'
import App from './app.vue'

createApp(App).use(FjordPlugin).mount('#app')
`,
    'vite.config.js':`import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({plugins: [vue()]})
`,
  }
}

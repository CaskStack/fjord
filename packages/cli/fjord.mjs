#!/usr/bin/env node
import { lstatSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { project } from './starters/project.mjs'
import { parseArgs } from 'node:util'

const usage = `Usage: fjord mcp
       fjord init [css|react|dashboard|dashboard-react|vue|nuxt|workspace] [--dir PATH] [--npm|--local PATH]

  css     Create fjord.css and fjord.html (default).
  react   Create fjord.css and FjordDemo.tsx for React 19.
  dashboard        Create an offline HTML dashboard.
  dashboard-react  Create a React 19 dashboard project.
  vue              Create a Vue 3 application with Vite.
  nuxt             Create a server-rendered Nuxt 4 application.
  workspace        Create a React 19 workspace with charts and settings.
  --npm   Pin application packages to this CLI version after npm publication.
  --local PATH  Use local Fjord archives from a distribution directory.
  --dir   Choose a destination. Defaults to the current directory.

No existing file will be overwritten. Dependencies are left unchanged.`

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fjord starter</title>
  <link rel="stylesheet" href="./fjord.css">
  <style>
    body { box-sizing: border-box; margin: 0; min-height: 100vh; padding: 10vh 0; font: 1rem/1.5 system-ui; }
    main { margin: auto; width: min(92%, 32rem); }
  </style>
</head>
<body data-fjord-material="glass" data-fjord-background="aurora">
  <main class="fj-card">
    <span class="fj-badge" data-tone="success">CSS installed</span>
    <h1>Welcome to Fjord</h1>
    <p>Try selecting a channel and resetting the form.</p>
    <form class="fj-field">
      <label for="channel">Campaign channel</label>
      <select class="fj-input" id="channel">
        <option>Email</option>
        <option>SMS</option>
      </select>
      <button class="fj-button" type="reset">Reset channel</button>
    </form>
  </main>
</body>
</html>
`

const react = `import { Button, Card, FjordProvider, Select } from '@caskstack/fjord-react'
import './fjord.css'

export default function FjordDemo() {
  return (
    <FjordProvider material="glass" background="aurora" style={{padding: '1rem'}}>
      <Card>
        <h1>Welcome to Fjord</h1>
        <form className="fj-field">
          <Select label="Campaign channel" name="channel">
            <option>Email</option>
            <option>SMS</option>
          </Select>
          <Button type="reset">Reset channel</Button>
        </form>
      </Card>
    </FjordProvider>
  )
}
`

// Both dashboards use the same document, styles and local sample records.
function starter(mode, dependency) {
  if (['vue','nuxt','workspace'].includes(mode)) return project(mode, dependency)
  if (mode === 'css') return {'fjord.html': html}
  if (mode === 'react') return {'FjordDemo.tsx': react}
  const asset = name => readFile(new URL('./starters/' + name, import.meta.url))
  return {
    'index.html': asset('index.html'),
    'theme.css': asset('theme.css'),
    'reports.js': asset('reports.js'),
    ...(mode === 'dashboard' ? { 'app.js': asset('app.js') } : {
      'app.jsx': asset('app.jsx'),
      'package.json': asset('manifest.json').then(data => {
        const manifest = JSON.parse(data)
        manifest.dependencies['@caskstack/fjord-react'] = dependency('react')
        return JSON.stringify(manifest, null, 2) + '\n'
      }),
      'build.mjs': asset('build.mjs'),
    }),
  }
}

async function init() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      npm: { type: 'boolean' },
      local: { type: 'string' },
      css: { type: 'boolean' },
      react: { type: 'boolean' },
      dir: { type: 'string', short: 'd' },
    },
  })
  if (values.help || !process.argv.slice(2).length) return console.log(usage)
  const [command, ...modes] = positionals
  if (command === 'mcp' && process.argv.length === 3) {
    await import('./dist/mcp.mjs')
    return
  }
  if (values.react) modes.push('react')
  if (values.css) modes.push('css')
  const [mode = 'css'] = modes
  const app = ['dashboard-react','vue','nuxt','workspace'].includes(mode)
  if (command !== 'init' || modes.length > 1 || values.dir === '' || values.local === '' ||
      (values.local && values.npm) || (!app && (values.local || values.npm || !['css','react','dashboard'].includes(mode)))) {
    throw new Error(usage)
  }

  const dir = resolve(values.dir ?? '.')
  const bundle = new URL('./dist/fjord.css', import.meta.url)
  if (lstatSync(new URL('./prepack.mjs', import.meta.url), { throwIfNoEntry: false })) {
    await import('./prepack.mjs')
  }
  const {version} = JSON.parse(await readFile(new URL('./package.json',import.meta.url)))
  function dependency(name) {
    if (values.npm) return version
    if (!values.local) return 'https://caskstack.github.io/fjord/npm/'+name+'.tgz'
    const archive = resolve(values.local, name+'.tgz')
    if (!lstatSync(archive,{throwIfNoEntry:false})?.isFile()) throw new Error('Missing local archive: '+archive)
    return 'file:'+archive
  }
  const files = {...starter(mode, dependency), 'fjord.css': readFile(bundle)}
  const entries = await Promise.all(Object.entries(files).map(async ([name, data]) =>
    [join(dir, name), await data]))
  // Check every destination before writing anything, then use exclusive writes.
  for (const [target] of entries) {
    if (lstatSync(target, { throwIfNoEntry: false })) throw new Error('Already exists: ' + target)
  }
  await mkdir(dir, { recursive: true })
  for (const [target, data] of entries) {
    await writeFile(target, data, { flag: 'wx' })
    console.log('Created ' + target)
  }
  console.log({
    css: 'Open fjord.html in your browser.',
    react: 'Render FjordDemo in a React 19 app with @caskstack/fjord-react installed.',
    dashboard: 'Open index.html in your browser.',
  }[mode] ?? 'From the project directory, run npm install and then npm run dev.')
}

init().catch(error => {
  console.error('fjord: ' + error.message)
  process.exitCode = 1
})

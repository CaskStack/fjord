#!/usr/bin/env node
import { lstatSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const usage = `Usage: fjord init [css|react] [--dir PATH]

  css     Create fjord.css and fjord.html (default).
  react   Create fjord.css and FjordDemo.tsx for React 19.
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
    body { margin: 0; background: var(--fj-bg); font: 1rem/1.5 system-ui; }
    main { margin: 10vh auto; width: min(92%, 32rem); }
  </style>
</head>
<body>
  <main class="fj-card fj-glass">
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

const react = `import { Button, Card, Select } from '@caskstack/fjord-react'
import './fjord.css'

export default function FjordDemo() {
  return (
    <Card glass>
      <h1>Welcome to Fjord</h1>
      <form className="fj-field">
        <Select label="Campaign channel" name="channel">
          <option>Email</option>
          <option>SMS</option>
        </Select>
        <Button type="reset">Reset channel</Button>
      </form>
    </Card>
  )
}
`

async function init() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      css: { type: 'boolean' },
      react: { type: 'boolean' },
      dir: { type: 'string', short: 'd' },
    },
  })
  if (values.help || !process.argv.slice(2).length) return console.log(usage)
  const [command, ...modes] = positionals
  if (values.react) modes.push('react')
  if (values.css) modes.push('css')
  const [mode = 'css'] = modes
  if (command !== 'init' || modes.length > 1 || !['css', 'react'].includes(mode) || values.dir === '') {
    throw new Error(usage)
  }

  const dir = resolve(values.dir ?? '.')
  const style = join(dir, 'fjord.css')
  const demo = join(dir, mode === 'react' ? 'FjordDemo.tsx' : 'fjord.html')
  // Detect both collisions before writing either file. Exclusive writes also
  // preserve files created between inspection and installation.
  for (const target of [style, demo]) {
    if (lstatSync(target, { throwIfNoEntry: false })) throw new Error('Already exists: ' + target)
  }
  const bundle = new URL('./dist/fjord.css', import.meta.url)
  if (lstatSync(new URL('./prepack.mjs', import.meta.url), { throwIfNoEntry: false })) {
    await import('./prepack.mjs')
  }
  const css = await readFile(bundle)
  await mkdir(dir, { recursive: true })
  await writeFile(style, css, { flag: 'wx' })
  await writeFile(demo, mode === 'react' ? react : html, { flag: 'wx' })
  console.log('Created ' + style + ' and ' + demo)
  console.log(mode === 'react'
    ? 'Render FjordDemo in a React 19 app with @caskstack/fjord-react installed.'
    : 'Open fjord.html in your browser.')
}

init().catch(error => {
  console.error('fjord: ' + error.message)
  process.exitCode = 1
})

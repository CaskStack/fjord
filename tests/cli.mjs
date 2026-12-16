import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('packed CLI installs CSS offline and preserves existing project files', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'fjord-cli-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const run = (command, args, dir = cwd) => execFileSync(command, args, {
    cwd: dir, encoding: 'utf8', stdio: 'pipe',
  })
  run('npm', ['pack', '--workspace', '@caskstack/fjord-cli', '--pack-destination', cwd, '--offline'], process.cwd())
  const tarball = readdirSync(cwd).find(file => file.endsWith('.tgz'))
  writeFileSync(join(cwd, 'package.json'), '{}')
  run('npm', ['install', '--offline', '--no-save', '--ignore-scripts', '--no-audit', '--no-fund', './' + tarball])
  const cli = (...args) => run(process.execPath, [join(cwd, 'node_modules/.bin/fjord'), ...args])
  const read = path => readFileSync(join(cwd, path), 'utf8')

  cli('init')
  assert.match(read('fjord.html'), /href="\.\/fjord\.css"/)
  const glassScope = /<body data-fjord-material="glass" data-fjord-background="aurora">/
  assert.match(read('fjord.html'), glassScope)
  const css = read('fjord.css')
  for (const selector of ['.fj-calendar', '.fj-input', '.fj-alert', '.fj-data-table', '.fj-tabs']) {
    assert.ok(css.includes(selector), selector)
  }
  assert.doesNotMatch(css, /@import/)
  cli('init', '--react', '--dir', 'project folder')
  assert.equal(read('project folder/fjord.css'), css)
  assert.match(read('project folder/FjordDemo.tsx'), /@caskstack\/fjord-react/)
  assert.match(read('project folder/FjordDemo.tsx'), /<FjordProvider material="glass" background="aurora"/)
  for (const mode of ['dashboard', 'dashboard-react']) {
    cli('init', mode, '--dir', mode)
    assert.match(read(mode + '/index.html'), glassScope)
    assert.equal(read(mode + '/fjord.css'), css)
  }
  assert.equal(read('package.json'), '{}')

  writeFileSync(join(cwd, 'fjord.css'), 'custom')
  assert.throws(() => cli('init'), /Already exists/)
  assert.equal(read('fjord.css'), 'custom')
  rmSync(join(cwd, 'fjord.css'))
  assert.throws(() => cli('init', 'css'), /Already exists/)
  assert.equal(existsSync(join(cwd, 'fjord.css')), false)
  assert.throws(() => cli('init', 'unknown', '--dir', 'unknown'), /Usage/)
  assert.equal(existsSync(join(cwd, 'unknown')), false)
})

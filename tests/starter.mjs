import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { JSDOM } from 'jsdom'

test('packed dashboard starters work offline and protect existing files', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'fjord-starters-'))
  t.after(() => rmSync(cwd, {recursive:true, force:true}))
  const run = (command, args, dir = cwd) => execFileSync(command, args, {
    cwd:dir, encoding:'utf8', stdio:'pipe',
  })
  run('npm', ['pack','--workspace','@caskstack/fjord-cli','--pack-destination',cwd,'--offline'], process.cwd())
  const tarball = readdirSync(cwd).find(name => name.endsWith('.tgz'))
  run('tar', ['-xzf', tarball])
  const init = (mode, dest) => run(process.execPath, ['package/fjord.mjs','init',mode,'--dir',dest])
  const read = file => readFileSync(join(cwd,file),'utf8')
  mkdirSync(join(cwd,'existing'))
  writeFileSync(join(cwd,'existing/package.json'),'{}')
  assert.throws(() => init('dashboard-react','existing'), /Already exists/)
  assert.deepEqual(readdirSync(join(cwd,'existing')),['package.json'])
  assert.equal(read('existing/package.json'),'{}')

  run(process.execPath,['package/fjord.mjs','init','dashboard-react','--npm','--dir','pinned'])
  assert.equal(JSON.parse(read('pinned/package.json')).dependencies['@caskstack/fjord-react'],
    JSON.parse(read('package/package.json')).version)
  assert.throws(()=>run(process.execPath,['package/fjord.mjs','init','css','--npm']),/Usage/)
  init('dashboard','static')
  const {window} = new JSDOM(read('static/index.html'), {runScripts:'outside-only'})
  t.after(() => window.close())
  for (const script of window.document.scripts) window.eval(read('static/'+script.getAttribute('src')))
  const period = window.document.getElementById('period')
  assert.equal(window.document.getElementById('rate').textContent,'15.0%')
  period.value = 'month'
  period.dispatchEvent(new window.Event('change'))
  assert.equal(window.document.getElementById('rate').textContent,'16.0%')
  assert.equal(window.document.querySelector('meter').value,6900)

  init('dashboard-react','app')
  const manifest = JSON.parse(read('app/package.json'))
  assert.equal(manifest.dependencies['@caskstack/fjord-react'],'https://caskstack.github.io/fjord/npm/react.tgz')
  // Resolve against this release's packages, even before the public archive updates.
  symlinkSync(resolve('node_modules'), join(cwd,'app/node_modules'),'junction')
  run(process.execPath,['build.mjs'],join(cwd,'app'))
  for (const name of ['index.html','theme.css','fjord.css','reports.js']) {
    assert.equal(read('app/dist/'+name),read('static/'+name))
  }
  assert.ok(read('app/dist/app.js').includes('Campaign results'))
})

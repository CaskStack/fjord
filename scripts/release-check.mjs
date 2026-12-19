// Verify the exact artifacts Pages will serve. No registry access or publication.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// KiB, measured independently for each tarball and minified browser entry.
const budgets = {
  workspace: {archive:36, raw:65, gzip:21},
  vue: {archive:14, raw:14, gzip:6},
  charts: {archive:25.5, raw:37, gzip:13.5},
  css:   {archive:43.25, raw:134, gzip:25.75},
  react: {archive:134.25, raw:164.5, gzip:56.5},
  orbs:  {archive:25.25, raw:36, gzip:15},
  glass: {archive:22.5, raw:30.5, gzip:11.25},
  cli:   {archive:64},
  mcp:   {archive:60.25},
  dom:   {archive:10.75, raw:13.5, gzip:5.75},
}
const required = {
  workspace:['queryGridRows','DataGrid','GridActions','WorkspaceShell','SmartForm','AnalyticsDashboard','gridCSV','gridWorkbook'],
  vue:['useFjord','fjordNuxtPlugin'],
  charts:['chartIssue','Chart','PeriodSwitcher','downloadChart','chartCSV'],
  react:['Slider','RangeSlider','Stepper','SplitButton','FjordProvider', 'Button', 'DashboardBuilder', 'VirtualGrid'],
  orbs:['mountOrb', 'mountWebGLOrb', 'bindOrbAudio'],
  glass:['observeHighlights','mountGlass', 'mountLiquidGlass', 'mountGlassControl'],
  dom:['mountFjord'],
}
const version = JSON.parse(await readFile('packages/react/package.json')).version
const workspaceLicense = await readFile('LICENSE','utf8')
const sums = (await readFile('dist/npm/SHA256SUMS','utf8')).trim().split('\n')
assert.equal(sums.length, Object.keys(budgets).length, 'Expected one checksum per package')
const dir = await mkdtemp(join(tmpdir(),'fjord-release-'))
const modules = join(dir,'node_modules')
const scope = join(modules,'@caskstack')
const imports = []
const sizes = {}

function limit(name, bytes, kib) {
  sizes[name] = {bytes, limitBytes:kib*1024}
  console.log(name.padEnd(28), (bytes/1024).toFixed(2).padStart(7), '/', kib, 'KiB')
  assert.ok(bytes <= kib * 1024, name+' exceeded its '+kib+' KiB budget')
}

function measure(name, content, raw, gzip) {
  limit(name+' raw',content.length,raw)
  limit(name+' gzip',gzipSync(content,{level:9}).length,gzip)
}

async function browserEntry(file) {
  const result = await build({
    entryPoints:[file], bundle:true, write:false, minify:true, format:'esm',
    platform:'browser', external:['react','react/*','vue','@caskstack/*'],
  })
  assert.equal(result.outputFiles.length,1,'Expected a self-contained client entry')
  return result.outputFiles[0].contents
}

try {
  await mkdir(scope,{recursive:true})
  // Resolve framework peers from the locked installation. Keep workspace packages out of resolution.
  for (const peer of ['react','@types','vue']) {
    await symlink(resolve('node_modules',peer),join(modules,peer),'dir')
  }
  for (const [name, budget] of Object.entries(budgets)) {
    const file = resolve('dist/npm',name+'.tgz')
    const bytes = await readFile(file)
    const hash = createHash('sha256').update(bytes).digest('hex')
    assert.ok(sums.includes(hash+'  '+name+'.tgz'),'Checksum mismatch for '+name)
    limit(name+' archive',bytes.length,budget.archive)
    const target = join(scope,'fjord-'+name)
    await mkdir(target)
    execFileSync('tar',['-xzf',file,'--strip-components=1','-C',target])
    const pkg = JSON.parse(await readFile(join(target,'package.json')))
    assert.equal(pkg.name,'@caskstack/fjord-'+name)
    assert.equal(pkg.version,version,pkg.name+' version mismatch')
    assert.equal(JSON.parse(await readFile('packages/'+name+'/package.json')).version,version)
    assert.equal(pkg.repository.directory,'packages/'+name)
    assert.ok(pkg.description && pkg.homepage)
    assert.equal(pkg.license,'MIT')
    assert.equal(await readFile(join(target,'LICENSE'),'utf8'),workspaceLicense)
    assert.notEqual(pkg.private,true)
    assert.equal(pkg.type,'module')
    assert.deepEqual(pkg.dependencies ?? {},{},'Unexpected runtime dependency in '+pkg.name)
    const expectedPeers = {
      workspace:{react:'^19.0.0','@caskstack/fjord-react':version,'@caskstack/fjord-charts':version},
      vue:{vue:'^3.5.0','@caskstack/fjord-dom':version},
      react:{react:'^19.0.0'},charts:{react:'^19.0.0'}
    }
    assert.deepEqual(pkg.peerDependencies ?? {},expectedPeers[name] ?? {})
    if (name==='cli' || name==='mcp') {
      const rpc = JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})
      const entry = join(target,pkg.bin[name==='cli'?'fjord':'fjord-mcp'])
      const response = JSON.parse(execFileSync(process.execPath,[entry,...(name==='cli'?['mcp']:[])],
        {input:rpc+'\n',encoding:'utf8',cwd:dir,timeout:10000}))
      assert.equal(response.result.tools.length,9)
      if (name==='mcp') continue
    }
    if (name==='cli') {
      const bin = join(target,pkg.bin.fjord)
      for (const mode of ['dashboard','dashboard-react','workspace']) {
        execFileSync(bin,['init',mode,'--dir',mode],{cwd:dir})
        assert.match(await readFile(join(dir,mode,'index.html'),'utf8'),/fjord\.css/)
      }
      assert.match(execFileSync(bin,['--help'],{cwd:dir,encoding:'utf8'}),/dashboard-react/)
      assert.deepEqual(await readFile(join(target,'dist/fjord.css')),
        Buffer.from(await browserEntry(join(scope,'fjord-css/style.css'))),'CLI CSS differs from published styles')
      continue
    }
    const main = pkg.exports['.'] ?? pkg.exports
    const entry = name==='css' ? main : main.default
    if (name!=='css') {
      assert.ok((await readFile(join(target,main.types))).length)
      imports.push('import * as '+name+' from '+JSON.stringify(pkg.name))
    }
    measure(name,await browserEntry(join(target,entry)),budget.raw,budget.gzip)
  }
  const source = imports.join('\n')+'\nexport { '+Object.keys(required).join(', ')+' }\n'
  await writeFile(join(dir,'client.mjs'),source)
  const api = await import(pathToFileURL(join(dir,'client.mjs')))
  // Baseline captured from the six Sprint 17 Pages archives. New exports are additive.
  const baseline = JSON.parse(await readFile('scripts/api-0.17.json','utf8'))
  for (const [name, entries] of Object.entries(baseline)) {
    for (const [key,kind] of Object.entries(entries)) {
      assert.equal(typeof api[name][key],kind,name+' incompatible export '+key)
    }
  }
  // Freeze the previous beta's declarations for 1.0. Even an additive
  // change deserves review before replacing any of these fingerprints.
  const declarations = JSON.parse(await readFile('scripts/declarations-0.28.json','utf8'))
  for (const [file,digest] of Object.entries(declarations)) {
    const code = await readFile(join(scope,'fjord-'+file),'utf8')
    assert.equal(createHash('sha256').update(code.replaceAll('\r\n','\n')).digest('hex'),
      digest,'Review TypeScript declaration change in '+file)
  }
  const runtimeExports = Object.values(baseline).reduce((n,entries)=>n+Object.keys(entries).length,0)
  const declarationFiles = Object.keys(declarations).length
  console.log('Verified',runtimeExports,'runtime exports and',declarationFiles,'declaration files')
  for (const key of ['FjordProvider','FjordButton','FjordSwitch','FjordField','FjordSelect','FjordTabs','FjordDialog','FjordPlugin','FjordAgentStatus','FjordStreamingText','FjordReasoning','FjordToolCall','FjordToolApproval','FjordAgentSteps','FjordContextMeter','FjordAgentRun']) {
    assert.equal(typeof api.vue[key],'object','Missing Vue export '+key)
  }
  const calls = []
  for (const [name, exports] of Object.entries(required)) {
    for (const key of exports) {
      assert.equal(typeof api[name][key],'function',name+' missing '+key)
      calls.push('void '+name+'.'+key)
    }
  }
  await writeFile(join(dir,'client.mts'),source+calls.join('\n'))
  await writeFile(join(dir,'consumer.tsx'),await readFile('scripts/consumer.tsx'))
  await writeFile(join(dir,'package.json'),JSON.stringify({type:'module'}))
  execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),
    '--strict','--noEmit','--target','ES2022','--module','NodeNext','--jsx','react-jsx','client.mts','consumer.tsx','workspace/report.tsx'],{cwd:dir,stdio:'inherit'})

  const form = renderToStaticMarkup(createElement(api.react.FjordProvider,
    {material:'frosted', background:'aurora'},
    createElement(api.react.Button,{material:'solid'},'Save')))
  for (const attribute of ['material="frosted"','background="aurora"','material="solid"']) {
    assert.ok(form.includes('data-fjord-'+attribute),'Missing provider markup for '+attribute)
  }
  const grid = renderToStaticMarkup(createElement(api.react.VirtualGrid,{
    label:'Release fixture', columns:[{key:'id',label:'ID'}],
    rows:Array.from({length:10000},(_,id)=>({id})), height:360, rowHeight:44, overscan:3,
  }))
  const count = (grid.match(/role="row"/g) ?? []).length
  assert.match(grid,/aria-rowcount="10001"/)
  assert.ok(count >= 10 && count <= 16,'Expected one viewport plus overscan, got '+count+' rows')
  console.log('10,000 records, '+count+' initial rows including header')
  measure('Studio',await readFile('dist/index.html'),650,190)
  const docs = await readFile('dist/docs/index.html')
  assert.ok(docs.includes(JSON.stringify('v'+version)),'Documentation version differs from packages')
  assert.deepEqual(await readFile('dist/docs/'+version+'/index.html'),docs)
  measure('Docs',docs,761,230)
  measure('Lab',await readFile('dist/lab/index.html'),224.75,58.5)
  const metrics = {version,runtimeExports,declarationFiles,grid:{records:10000,initialRows:count},sizes}
  const manifest = JSON.parse(await readFile('dist/npm/release.json','utf8'))
  assert.equal(manifest.version,version)
  assert.equal(manifest.tag,'latest')
  assert.equal(manifest.packages.length,sums.length)
  for (const pkg of manifest.packages) {
    assert.equal(sizes[pkg.file.replace('.tgz',' archive')].bytes,pkg.bytes)
    assert.ok(sums.includes(pkg.sha256+'  '+pkg.file))
  }
  await writeFile('dist/npm/metrics.json',JSON.stringify(metrics,null,2)+'\n')
  console.log('Verified Fjord '+version+' release artifacts')
} finally {
  await rm(dir,{recursive:true,force:true})
}

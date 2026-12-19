import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {build} from 'esbuild'

const json = async path => JSON.parse(await readFile(path,'utf8'))
const dest = resolve('dist/npm')
const names = ['css','dom','orbs','glass','react','charts','cli','mcp','workspace','vue']

export function validatePackage(pkg, name, version, lock) {
  assert.match(version,/^2\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, 'Expected a stable 2.x version')
  assert.equal(pkg.name,'@caskstack/fjord-'+name)
  assert.equal(pkg.version,version)
  assert.equal(lock.version,version,'Workspace lockfile drift for '+name)
  assert.equal(lock.name,pkg.name)
  assert.deepEqual(pkg.publishConfig,{access:'public',tag:'latest'})
  assert.equal(pkg.repository.url,'git+https://github.com/CaskStack/fjord.git')
  assert.equal(pkg.repository.directory,'packages/'+name)
  assert.deepEqual(pkg.scripts ?? {},name==='cli'?{prepack:'node prepack.mjs'}:{})
}

export async function checkRegistry({write=false}={}) {
  const lock = await json('package-lock.json')
  const {version} = await json('packages/react/package.json')
  const dir = await mkdtemp(join(tmpdir(),'fjord-npm-'))
  const run = (cmd,args) => execFileSync(cmd,args,{cwd:dir,encoding:'utf8',stdio:'pipe'})
  const npm = (...args) => run('npm',[...args,'--offline','--ignore-scripts','--no-audit','--no-fund','--cache',join(dir,'cache')])
  try {
    const packages = []
    const sums = (await readFile(join(dest,'SHA256SUMS'),'utf8')).trim().split('\n')
    assert.equal(sums.length,names.length)
    const archives = names.map(name=>join(dest,name+'.tgz'))
    assert.deepEqual((await readdir(dest)).filter(f=>f.endsWith('.tgz')).sort(),names.map(n=>n+'.tgz').sort())
    for (const [i,name] of names.entries()) {
      const file = archives[i]
      const pkg = JSON.parse(run('tar',['-xOzf',file,'package/package.json']))
      validatePackage(pkg,name,version,lock.packages['packages/'+name])
      const report = JSON.parse(npm('publish',file,'--dry-run','--json','--access=public','--tag=latest'))
      // npm versions return either a single record or a map keyed by package name.
      const info = report[pkg.name] ?? report
      const bytes = await readFile(file)
      const integrity = 'sha512-'+createHash('sha512').update(bytes).digest('base64')
      const sha256 = createHash('sha256').update(bytes).digest('hex')
      assert.ok(sums.includes(sha256+'  '+name+'.tgz'),'Checksum mismatch for '+name)
      assert.equal(info.id,pkg.name+'@'+version)
      assert.equal(info.integrity,integrity)
      assert.equal(info.size,bytes.length)
      for (const path of ['LICENSE','README.md','package.json']) {
        assert.ok(info.files.some(f=>f.path===path && f.size>0),pkg.name+' missing '+path)
      }
      packages.push({name:pkg.name,file:name+'.tgz',bytes:bytes.length,files:info.files.length,
        sha256,integrity})
      console.log('Offline npm dry run',info.id)
    }

    // Pack the locked peer graphs locally. The temporary consumer starts with an empty cache.
    await writeFile(join(dir,'package.json'),'{"private":true}')
    const paths = new Set(['node_modules/react','node_modules/react-dom','node_modules/vue'])
    for (const path of paths) {
      const entry = lock.packages[path]
      for (const dep of Object.keys(entry.dependencies ?? {})) {
        const nested = path+'/node_modules/'+dep
        paths.add(lock.packages[nested] ? nested : 'node_modules/'+dep)
      }
    }
    const peers = [...paths].map(path=>{
      const [peer] = JSON.parse(npm('pack',resolve(path),'--json'))
      assert.equal(peer.version,lock.packages[path].version)
      return './'+peer.filename
    })
    npm('install','--save-exact','--strict-peer-deps',...peers,...archives)
    npm('ci','--strict-peer-deps')
    const installed = (await json(join(dir,'package-lock.json'))).packages
    for (const pkg of packages) {
      const entry = installed['node_modules/'+pkg.name]
      assert.equal(entry.version,version)
      assert.equal(entry.integrity,pkg.integrity)
    }
    const cli = join(dir,'node_modules/.bin/fjord')
    run(process.execPath,[cli,'init','dashboard-react','--npm','--dir','dashboard'])
    run(process.execPath,[cli,'init','workspace','--npm','--dir','workspace'])
    await build({absWorkingDir:dir,entryPoints:['workspace/app.jsx'],bundle:true,jsx:'automatic',write:false})
    const app = await json(join(dir,'dashboard/package.json'))
    assert.equal(app.dependencies['@caskstack/fjord-react'],version)
    await build({absWorkingDir:dir,entryPoints:['dashboard/app.jsx'],bundle:true,jsx:'automatic',write:false})
    await build({absWorkingDir:dir,stdin:{contents:"import {DataGrid} from '@caskstack/fjord-workspace';import {FjordPlugin} from '@caskstack/fjord-vue';import {createTheme} from '@caskstack/fjord-workspace/theme';console.log(DataGrid,FjordPlugin,createTheme())",resolveDir:dir},bundle:true,write:false})
    const manifest = {version,tag:'latest',access:'public',packages}
    const output = join(dest,'release.json')
    if (write) await writeFile(output,JSON.stringify(manifest,null,2)+'\n')
    else assert.deepEqual(await json(output),manifest,'Release manifest drift')
    console.log('Verified offline npm install, clean install and dashboard bundle for '+version)
  } finally {
    await rm(dir,{recursive:true,force:true})
  }
}

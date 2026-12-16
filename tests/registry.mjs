import {build} from 'esbuild'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validatePackage} from '../scripts/registry.mjs'

const read = path => JSON.parse(readFileSync(path,'utf8'))
const lock = read('package-lock.json').packages
const pkg = read('packages/react/package.json')
const check = (input, entry=lock['packages/react']) => validatePackage(input,'react',pkg.version,entry)

test('the stable release channel covers every locked workspace',()=>{
  const workspaces = Object.keys(lock).filter(key=>key.startsWith('packages/'))
  assert.equal(workspaces.length,10)
  for(const path of workspaces){
    validatePackage(read(path+'/package.json'),path.slice('packages/'.length),pkg.version,lock[path])
  }
})

test('registry checks reject release channel and version drift',()=>{
  assert.throws(()=>check({...pkg,publishConfig:{access:'public',tag:'rc'}}))
  assert.throws(()=>check({...pkg,publishConfig:{access:'public',tag:'beta'}}))
  assert.throws(()=>check({...pkg,publishConfig:{access:'restricted',tag:'latest'}}))
  assert.throws(()=>check({...pkg,version:'1.0.0-rc.1'}))
  assert.throws(()=>check(pkg,{name:pkg.name,version:'0.0.0'}))
  assert.throws(()=>validatePackage({...pkg,version:'1.0.0-rc.1'},'react','1.0.0-rc.1',{...pkg,version:'1.0.0-rc.1'}),/stable 2/)
})

test('registry checks reject mismatched package and repository paths',()=>{
  assert.throws(()=>check({...pkg,name:'@caskstack/fjord-dom'}))
  assert.throws(()=>check({...pkg,repository:{...pkg.repository,directory:'packages/dom'}}))
})

test('the React entry shares one external import per peer module', async () => {
  const {metafile} = await build({
    entryPoints:['packages/react/dist/index.js'], bundle:true, write:false,
    format:'esm', external:['react','react/*'], metafile:true,
  })
  const imports = Object.values(metafile.inputs).flatMap(input=>input.imports)
  assert.deepEqual(imports.filter(item=>item.external).map(item=>item.path).sort(),
    ['react','react/jsx-runtime'])
})

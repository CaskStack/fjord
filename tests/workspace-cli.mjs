import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {parse, compileScript} from 'vue/compiler-sfc'
import {build} from 'esbuild'

test('packed CLI creates Vue, Nuxt and workspace applications offline with explicit package sources', async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'fjord-starters-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const [archive]=JSON.parse(execFileSync('npm',['pack','--workspace','@caskstack/fjord-cli','--json','--offline','--pack-destination',cwd],{stdio:'pipe'}))
  execFileSync('tar',['-xzf',archive.filename],{cwd})
  const init=(mode,dir,...args)=>execFileSync(process.execPath,['package/fjord.mjs','init',mode,'--dir',dir,...args],{cwd,stdio:'pipe'})
  const read=(dir,file)=>readFileSync(join(cwd,dir,file),'utf8')
  const local='local archives'
  mkdirSync(join(cwd,local))
  for (const name of ['vue','dom','charts','react','workspace']) writeFileSync(join(cwd,local,name+'.tgz'),'')
  for (const mode of ['vue','nuxt','workspace','dashboard-react']) {
    for (const [key,args] of [['pages',[]],['registry',['--npm']],['local',['--local',local]]]) {
      const dir=mode+'-'+key
      init(mode,dir,...args)
      const pkg=JSON.parse(read(dir,'package.json'))
      assert.ok(pkg.scripts.build && pkg.scripts.dev)
      const names=mode==='dashboard-react'?['react']:mode==='workspace'?['workspace','react','charts']:['vue','dom']
      for (const name of names) {
        const expected=key==='pages'?'https://caskstack.github.io/fjord/npm/'+name+'.tgz':
          key==='registry'?archive.version:'file:'+join(cwd,local,name+'.tgz')
        assert.equal(pkg.dependencies['@caskstack/fjord-'+name],expected)
      }
      if (key!=='pages') continue
      assert.match(read(dir,'fjord.css'),/\.fj-button/)
      if (mode==='vue'||mode==='nuxt') {
        const {descriptor,errors}=parse(read(dir,'app.vue'))
        assert.deepEqual(errors,[])
        assert.match(compileScript(descriptor,{id:'fjord',inlineTemplate:true}).content,/FjordSwitch/)
        assert.match(read(dir,mode==='vue'?'main.js':'fjord-plugin.ts'),/@caskstack\/fjord-vue/)
      } else if (mode==='workspace') {
        await build({entryPoints:[join(cwd,dir,'app.jsx')],nodePaths:[join(process.cwd(),'node_modules')],bundle:true,write:false})
      }
    }
  }
  for (const [mode,...flags] of [['workspace','--local','missing'],['nuxt','--npm','--local',local],['css','--local',local]]) {
    assert.throws(()=>init(mode,'rejected',...flags),/Missing local archive|Usage/)
    assert.equal(existsSync(join(cwd,'rejected')),false)
  }
  mkdirSync(join(cwd,'protected'))
  writeFileSync(join(cwd,'protected','app.vue'),'custom')
  assert.throws(()=>init('vue','protected'),/Already exists/)
  assert.equal(read('protected','app.vue'),'custom')
  assert.equal(existsSync(join(cwd,'protected','package.json')),false)
})

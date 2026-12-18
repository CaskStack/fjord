import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import ts from 'typescript'
import { build } from 'esbuild'
import { components } from '../examples/docs/reference.js'
import * as vue from '../packages/vue/dist/index.js'
import {vueControls} from '../examples/docs/vue-reference.js'
import * as workspace from '../packages/workspace/dist/index.js'
import {Chart} from '../packages/charts/dist/index.js'
import {skillMarkdown} from './skill.mjs'
import * as react from '../packages/react/dist/index.js'

const {version} = JSON.parse(await readFile('packages/react/package.json','utf8'))
const site = 'https://caskstack.github.io/fjord/'
const docs = site+'docs/'+version+'/'
assert.deepEqual(components.filter(c=>!c.package).map(c=>c.name).sort(),Object.keys(react).sort(),'Document each React export exactly once')
assert.equal(typeof Chart,'function')
assert.deepEqual(components.filter(c=>c.package==='@caskstack/fjord-workspace').map(c=>c.name).sort(),
  Object.keys(workspace).filter(k=>/^[A-Z]/.test(k)).sort())
assert.equal(components.find(c=>c.name==='Chart').package,'@caskstack/fjord-charts')
const entry='packages/react/dist/index.d.ts'
const chartsEntry='packages/charts/dist/index.d.ts'
const entries=[entry,chartsEntry,'packages/workspace/dist/index.d.ts']
const program=ts.createProgram(entries,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.NodeNext,strict:true,skipLibCheck:true})
const checker=program.getTypeChecker()
const symbols=entries.flatMap(path=>checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(path))))
function describe(component) {
  const symbol=symbols.find(s=>s.name===component.name)
  const signature=checker.getTypeOfSymbol(symbol).getCallSignatures()[0]
  assert.ok(signature,component.name)
  const param=signature.getParameters()[0]
  const fields=param ? checker.getPropertiesOfType(checker.getTypeOfSymbol(param)) : []
  // Keep Fjord fields and required attributes. Avoid repeating hundreds of
  // standard HTML event handlers for every component.
  const properties=fields.filter(p=>!(p.flags & ts.SymbolFlags.Optional) ||
    p.declarations?.some(d=>!d.getSourceFile().fileName.includes('node_modules/')))
    .map(p=>({name:p.name,required:!(p.flags & ts.SymbolFlags.Optional),
      type:checker.typeToString(checker.getTypeOfSymbol(p),signature.declaration,ts.TypeFormatFlags.NoTruncation)
        .replace(/import\("[^"]+"\)\./g,'')}))
  let variants
  if (component.name==='Chart') {
    const config=checker.getTypeOfSymbol(fields.find(p=>p.name==='config'))
    variants=checker.getTypeOfSymbol(config.getProperty('kind')).types.map(t=>t.value)
    for (const kind of variants) assert.ok(component.description.includes(kind),'Document Chart kind '+kind)
  }
  return {...component,variants,properties,signature:signature.declaration.parameters[0]?.type?.getText() ?? '{}',
    url:docs+'#'+component.name}
}
const tokens={}
for (const file of ['style','material','presets']) {
  const css=await readFile('packages/css/'+file+'.css','utf8')
  for (const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const key=[':root',':root, [data-fjord-mode]'].includes(selector.trim())?'base':selector.trim().match(/\[data-fjord-(?:material|preset)="?(\w+)"?\]$/)?.[1]
    if(!key) continue
    for(const [,name,value] of body.matchAll(/(--fj-[\w-]+):\s*([^;{}]+);/g)){
      if(!value.includes('data:image')) (tokens[key]??={})[name]=value.trim()
    }
  }
}
// Namespace Vue exports to avoid collisions with React's FjordProvider.
const vueEntries=vueControls.map(({name,code,description})=>{
  const signature='Vue.'+name
  const properties=Object.entries(vue[name].props).map(([name,field])=>({
    name,required:!!field.required,type:(field.type??field).name
  }))
  return {name:signature,exportName:name,group:'Vue',description,code,signature,properties,
    package:'@caskstack/fjord-vue',props:'Vue 3.5 or Nuxt. Bind v-model to a writable ref.',url:docs+'#vue'}
})
const registry={version,site,docs,tokens,components:[...components.map(describe),...vueEntries]}
await mkdir('packages/mcp/dist',{recursive:true})
await mkdir('packages/cli/dist',{recursive:true})
await writeFile('dist/registry.json',JSON.stringify(registry,null,2)+'\n')
await writeFile('dist/llms.txt',[
  '# Fjord UI '+version,'','> React 19, native DOM and CSS controls by CaskStack. Liquid is the default motion. Respect reduced motion and preserve keyboard focus.','',
  '## Guides','- [Vue and Nuxt]('+docs+'#vue)','- [Token builder]('+docs+'#tokens)','- [Manual]('+docs+')','- [Structured component registry]('+site+'registry.json)',
  '- [MCP tools and setup](https://github.com/CaskStack/fjord/blob/main/packages/mcp/README.md)',
  '- [Package versions and checksums]('+site+'npm/release.json)','',
  '## Components',...registry.components.map(c=>'- ['+c.name+']('+c.url+') '+c.description),''
].join('\n'))
// Installable Claude skill: committed copy for `skills/`, plus the published dist copies.
const skill=skillMarkdown(registry)
for (const dir of ['skills/fjord-ui','dist/skills/fjord-ui','packages/mcp/dist/skills/fjord-ui']) {
  await mkdir(dir,{recursive:true})
  await writeFile(dir+'/SKILL.md',skill)
}
for (const [name,platform] of [['stdio','node'],['worker','browser']]) {
  await build({entryPoints:['packages/mcp/'+name+'.mjs'],bundle:true,format:'esm',platform,
    target:'es2022',outfile:'packages/mcp/dist/'+name+'.mjs',minify:true})
}
await copyFile('packages/mcp/dist/stdio.mjs','packages/cli/dist/mcp.mjs')

await import('../examples/gallery/build.mjs')

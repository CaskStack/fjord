import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {agentPrompt} from '../examples/docs/agent-prompt.js'

const registry=JSON.parse(readFileSync('dist/registry.json'))
const site=registry.site
const installLine=item=>agentPrompt(item,site).split('\n').find(l=>l.trim().startsWith('npm install'))

test('Vue copy prompt installs the required @caskstack/fjord-dom peer (gallery install snippet does)',()=>{
  const item=registry.components.find(c=>c.group==='Vue')
  assert.ok(JSON.parse(readFileSync('packages/vue/package.json')).peerDependencies['@caskstack/fjord-dom'])
  assert.match(installLine(item),/npm\/dom\.tgz/)
})

test('workspace copy prompt installs fjord-react and fjord-charts used by workspace components',()=>{
  const item=registry.components.find(c=>c.name==='DataGrid')
  const line=installLine(item)
  assert.match(line,/npm\/react\.tgz/)
  assert.match(line,/npm\/charts\.tgz/)
})

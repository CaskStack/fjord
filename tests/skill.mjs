import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {agentPrompt} from '../examples/docs/agent-prompt.js'

const registry=JSON.parse(readFileSync('dist/registry.json'))
const skill=readFileSync('skills/fjord-ui/SKILL.md','utf8')

test('skill has valid frontmatter',()=>{
  const m=skill.match(/^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/)
  assert.ok(m,'frontmatter')
  assert.equal(m[1],'fjord-ui')
  assert.ok(m[2].length>40 && m[2].length<1024)
})

test('skill lists every documented component and matches dist copies',()=>{
  for(const c of registry.components) assert.ok(skill.includes('['+c.name+']('+c.url+')'),c.name)
  assert.ok(skill.includes('llms.txt') && skill.includes('registry.json') && skill.includes('fjord-mcp'))
  for(const p of ['dist/skills/fjord-ui/SKILL.md','packages/mcp/dist/skills/fjord-ui/SKILL.md'])
    assert.equal(readFileSync(p,'utf8'),skill,p)
})

test('copy prompt is generated from reference data for every component',()=>{
  for(const c of registry.components){
    const text=agentPrompt(c,registry.site)
    assert.ok(text.includes(c.description) && text.includes(c.props) && text.includes(c.code.split('\n')[0]),c.name)
    assert.ok(text.includes('prefers-reduced-motion') && text.includes('aria-live') && text.includes('llms.txt'))
    assert.ok(text.includes(c.package??(c.group==='Vue'?'@caskstack/fjord-vue':'@caskstack/fjord-react')),c.name)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {createTheme, parseTheme, themeAttributes, themeVariables, themeCSS, contrastRatio} from '@caskstack/fjord-workspace/theme'

test('theme exports preserve all tokens in CSS and JSON',()=>{
  for (const preset of ['light','dark','contrast']) {
    const t = createTheme(preset)
    t.name='cellar-1'
    t.colors.danger='#AA00BB'
    t.motion='reduced'
    assert.deepEqual(parseTheme(JSON.stringify(t)),t)
    assert.deepEqual(parseTheme(themeCSS(t).replaceAll('\n','\r\n')),t)
    assert.equal(themeAttributes(t)['data-fjord-motion'],'reduced')
    assert.equal(themeVariables(t)['--fj-danger'],'#AA00BB')
    assert.equal(themeVariables(t)['--fj-radius'],'12px')
    assert.match(themeCSS(t),/^\[data-fjord-theme="cellar-1"\]/)
    assert.notEqual(createTheme(preset).colors.danger,t.colors.danger)
  }
})

test('only known keys and safe CSS values can enter a theme',()=>{
  const t=createTheme()
  for (const patch of [{name:'"]{}body{'},{material:'none'},{motion:'fast'},{version:2},{blur:-1},{radius:3.5},{space:100},
    {colors:{...t.colors,text:'red; background:url(x)'}},{colors:null},{other:'x'}]) {
    assert.throws(()=>parseTheme(JSON.stringify({...t,...patch})))
    assert.throws(()=>themeCSS({...t,...patch}))
  }
  assert.throws(()=>parseTheme(themeCSS(t)+'body{}'))
  assert.throws(()=>parseTheme('{"__proto__":{"polluted":true}}'))
  assert.throws(()=>createTheme('other'))
})

test('opaque contrast calculations preserve threshold precision',()=>{
  assert.equal(contrastRatio('#000000','#ffffff'),21)
  assert.equal(contrastRatio('#112233','#112233'),1)
  assert.ok(contrastRatio('#777777','#ffffff')<4.5)
  assert.throws(()=>contrastRatio('transparent','#ffffff'))
})

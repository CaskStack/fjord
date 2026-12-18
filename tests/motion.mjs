import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const css = (await readFile('packages/css/motion.css','utf8')).replace(/\/\*[^]*?\*\//g,'')
const gate = '@media (prefers-reduced-motion:no-preference) {\n    @scope (:root:not([data-fjord-motion=none],[data-fjord-motion=reduced])) to ([data-fjord-motion=none],[data-fjord-motion=reduced]) {'

test('the motion layer ships in the stylesheet inside the fjord layer', async () => {
  assert.match(await readFile('packages/css/style.css','utf8'),/^@import "\.\/motion\.css";$/m)
  assert.match(css.trim(),/^@layer fjord \{[^]*\}$/)
})

test('every transition and animation sits behind both reduced motion gates', () => {
  const [before, ...after] = css.split(gate)
  assert.equal(after.length,1,'expected one gate')
  assert.doesNotMatch(before,/\b(transition|animation)\s*:|@starting-style/)
  for (const need of ['@starting-style','interpolate-size:allow-keywords','allow-discrete','transform:scale(.97)']) {
    assert.ok(after[0].includes(need),need)
  }
  // The gate closes only at the end of the layer.
  assert.match(after[0],/\n    \}\n  \}\n\}\n$/)
})

test('motion follows the house policy: one ease-out, under 300ms, no shrinking below .97', () => {
  assert.match(css,/--fj-motion-ease:cubic-bezier\(\.23,1,\.32,1\)/)
  assert.match(css,/--fj-motion-time:min\(var\(--fj-tempo,\.2s\),\.28s\)/)
  const timed = css.split(gate)[1].match(/(transition|animation):[^;}]+/g)
  assert.ok(timed.length >= 6)
  for (const rule of timed) {
    assert.ok(rule.split(/,(?![^(]*\))/).every(part=>part.includes('var(--fj-motion-time)')),rule)
    assert.doesNotMatch(rule,/linear\(|steps\(|cubic-bezier/)
  }
  for (const [,value] of css.matchAll(/scale\(([\d.]+)\)/g)) assert.ok(Number(value) >= .97)
})

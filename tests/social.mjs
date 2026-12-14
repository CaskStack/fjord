import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'

test('the static homepage advertises the deployed social preview without JavaScript', () => {
  const {document} = new JSDOM(readFileSync('dist/index.html','utf8').split('<style>')[0]).window
  const meta = key => document.head.querySelector(`meta[property="${key}"],meta[name="${key}"]`)?.content
  const home = 'https://caskstack.github.io/fjord/'
  assert.equal(meta('og:url'),home)
  assert.equal(document.querySelector('link[rel="canonical"]').href,home)
  assert.equal(meta('og:image'),home+'fjord-og.jpg?v=1.0.2')
  assert.equal(meta('og:image:type'),'image/jpeg')
  assert.equal(meta('og:image:width'),'1200')
  assert.equal(meta('og:image:height'),'630')
  assert.equal(meta('twitter:card'),'summary_large_image')
  for (const key of ['title','description','image','image:alt']) {
    assert.ok(meta('og:'+key))
    assert.equal(meta('twitter:'+key),meta('og:'+key))
  }
  assert.deepEqual(readFileSync('dist/fjord-og.jpg'),readFileSync('examples/fjord-og.jpg'))
})

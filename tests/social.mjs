import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {JSDOM} from 'jsdom'

const home = 'https://caskstack.github.io/fjord/'
const image = readFileSync('examples/fjord-og.jpg')
const asset = 'fjord-og-' + createHash('sha256').update(image).digest('hex').slice(0,12) + '.jpg'
const {version} = JSON.parse(readFileSync('packages/react/package.json'))
const manuals = readdirSync('dist/docs',{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>'docs/'+d.name+'/')

test('both the original and fingerprinted social images are deployed', () => {
  for (const file of ['fjord-og.jpg',asset]) assert.deepEqual(readFileSync('dist/'+file),image)
})

for (const route of ['', 'lab/', 'docs/', ...manuals]) {
  test('static large-image card before inline styles on /'+route, () => {
    const page = readFileSync('dist/'+route+'index.html','utf8')
    const {document} = new JSDOM(page.slice(0,4096).split(/<style|<script/)[0]).window
    function meta(key) {
      const attribute = key.startsWith('twitter:') ? 'name' : 'property'
      const tags = document.head.querySelectorAll(`meta[${attribute}="${key}"]`)
      assert.equal(tags.length,1,key)
      return tags[0].content
    }
    const canonical = home+(route==='docs/'+version+'/' ? 'docs/' : route)
    assert.equal(meta('og:url'),canonical)
    assert.equal(document.querySelector('link[rel="canonical"]').href,canonical)
    assert.equal(meta('og:image'),home+asset)
    assert.equal(meta('og:image:type'),'image/jpeg')
    assert.equal(meta('og:image:width'),'1200')
    assert.equal(meta('og:image:height'),'630')
    assert.equal(meta('twitter:card'),'summary_large_image')
    for (const key of ['title','description','image','image:alt']) {
      assert.ok(meta('og:'+key))
      assert.equal(meta('twitter:'+key),meta('og:'+key))
    }
  })
}

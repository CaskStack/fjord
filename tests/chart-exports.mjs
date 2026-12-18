import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { chartCSV, downloadChart } from '../packages/charts/dist/exports.js'

const config = {
  title: 'Visits / Revenue', kind: 'area',
  labels: ['A, "B"', ' =2+2', 'C\nD'],
  series: [{name: '@Visits', values: [1, -2, 3]}, {name: 'Sales', values: [4, 5, 6]}],
}

test('CSV preserves numeric cells, quotes text and neutralizes spreadsheet formulas', () => {
  assert.equal(chartCSV(config), [
    '"Label","\'@Visits","Sales"', '"A, ""B""",1,4', '"\' =2+2",-2,5', '"C\nD",3,6', ''
  ].join('\r\n'))
})

function fixture(t) {
  const {window} = new JSDOM('<style>rect {fill: navy}</style><svg viewBox="0 0 640 300"><rect/></svg>')
  t.after(() => window.close())
  const svg = window.document.querySelector('svg')
  const blobs = [], revoked = [], downloads = []
  window.URL.createObjectURL = blob => 'blob:' + blobs.push(blob)
  window.URL.revokeObjectURL = url => revoked.push(url)
  window.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download) }
  window.setTimeout = fn => fn()
  return {window, svg, blobs, revoked, downloads}
}

test('SVG snapshot embeds styling without changing the mounted plot and releases file URLs', async t => {
  const {window, svg, blobs, revoked, downloads} = fixture(t)
  const before = svg.outerHTML
  // Use native Blob.text for the snapshot.
  window.Blob = Blob
  await downloadChart(svg, config, 'svg')
  const xml = await blobs[0].text()
  assert.match(xml, /xmlns="http:\/\/www.w3.org\/2000\/svg"/)
  assert.match(xml, /width="640" height="300"/)
  assert.match(xml, /fill: navy/)
  assert.equal(svg.outerHTML, before)
  assert.equal(window.document.querySelector('a'), null)
  assert.deepEqual(downloads, ['Visits-Revenue.svg'])
  assert.deepEqual(revoked, ['blob:1'])
})

test('PNG encodes a double-resolution canvas and revokes both URLs', async t => {
  const {window, svg, blobs, revoked, downloads} = fixture(t)
  window.Image.prototype.decode = async () => {}
  let size
  window.HTMLCanvasElement.prototype.getContext = () => ({
    drawImage: (_, x, y, w, h) => { size = [x, y, w, h] }
  })
  window.HTMLCanvasElement.prototype.toBlob = (done, type) => done(new window.Blob([], {type}))
  await downloadChart(svg, config, 'png')
  assert.deepEqual(size, [0, 0, 1280, 600])
  assert.equal(blobs[1].type, 'image/png')
  assert.deepEqual(downloads, ['Visits-Revenue.png'])
  assert.deepEqual(revoked, ['blob:1', 'blob:2'])
})

test('PNG decode errors release the source and skip download', async t => {
  const {window, svg, revoked, downloads} = fixture(t)
  window.Image.prototype.decode = async () => { throw new Error('Decode failure') }
  await assert.rejects(downloadChart(svg, config, 'png'), /Decode failure/)
  assert.deepEqual(revoked, ['blob:1'])
  assert.deepEqual(downloads, [])
})

test('a snapshot finishes running animations and transitions before reading styles', async t => {
  const {window, svg, blobs} = fixture(t)
  window.Blob = Blob
  const rect = svg.querySelector('rect')
  let finished = 0
  // Stand in for a bar that is still growing and fading when the download starts.
  rect.style.opacity = '0'
  svg.getAnimations = options => {
    assert.deepEqual(options, {subtree: true})
    return [{finish() { finished++; rect.style.removeProperty('opacity') }}, {finish() { finished++ }}]
  }
  await downloadChart(svg, config, 'svg')
  assert.equal(finished, 2)
  assert.doesNotMatch(await blobs[0].text(), /opacity: 0/)
})

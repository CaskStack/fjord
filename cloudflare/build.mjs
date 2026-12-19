// Run after the normal distribution checks. Do not change the release archives
// or the original Pages build used by existing apps and CLI versions.
import {mkdir,cp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const output='cloudflare/dist/public'
const origin='https://fjordui.com/'
const original='https://caskstack.github.io/fjord/'
const manifest=JSON.parse(await readFile('dist/npm/release.json','utf8'))
const catalog=JSON.parse(await readFile('dist/registry.json','utf8'))
assert.equal(manifest.version,catalog.version)
assert.equal(catalog.site,original)
assert.equal(manifest.packages.length,10)
await rm('cloudflare/dist',{recursive:true,force:true})
await cp('dist',output,{recursive:true})
// Keep the original Studio and legacy fragment links available on the custom domain.
await mkdir(output+'/studio',{recursive:true})
const studio=(await readFile(output+'/index.html','utf8'))
  .replaceAll('./assistant/', '../assistant/')
  .replace('rel="canonical" href="'+original+'"','rel="canonical" href="'+original+'studio/"')
  .replace('property="og:url" content="'+original+'"','property="og:url" content="'+original+'studio/"')
await writeFile(output+'/studio/index.html',studio)
const gallery=(await readFile(output+'/components/index.html','utf8'))
  .replaceAll(original+'components/',original)
  .replace(/(href|src)="(gallery.css|gallery.js|aurora.webp)"/g,'$1="components/$2"')
  .replace('<head>',`<head><script>
if(location.hash && !['#gallery','#blocks'].includes(location.hash) && !location.hash.startsWith('#/'))
  location.replace('/studio/'+location.search+location.hash)
</script>`)
await writeFile(output+'/index.html',gallery)
for(const pkg of manifest.packages) {
  const file=await readFile(output+'/npm/'+pkg.file)
  assert.equal(createHash('sha256').update(file).digest('hex'),pkg.sha256)
}
const rewrite=async file=>(await readFile(file,'utf8')).replaceAll(original,origin)
for(const file of await readdir(output,{recursive:true})) {
  if(!file.endsWith('.html') && !['registry.json','llms.txt'].includes(file)) continue
  let body=await rewrite(output+'/'+file)
  if(file==='llms.txt') body+='\n## Hosted MCP\n\n- [Streamable HTTP endpoint]('+origin+'mcp)\n'
  await writeFile(output+'/'+file,body)
}
await writeFile('cloudflare/dist/mcp.mjs',await rewrite('packages/mcp/dist/worker.mjs'))
console.log('Prepared Fjord '+manifest.version+' for '+origin)

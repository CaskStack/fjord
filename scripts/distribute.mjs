import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile, rename, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const dest = resolve('dist/npm')
await mkdir(dest, {recursive:true})
const sums = []
for (const name of ['css','orbs','react','charts','glass','cli','dom','mcp','workspace','vue']) {
  const cwd = resolve('packages', name)
  await copyFile('LICENSE', cwd + '/LICENSE')
  const [pkg] = JSON.parse(execFileSync('npm', ['pack','--json','--pack-destination',dest],{cwd,encoding:'utf8'}))
  const file = name+'.tgz'
  await rename(dest+'/'+pkg.filename,dest+'/'+file)
  const digest = createHash('sha256').update(await readFile(dest+'/'+file)).digest('hex')
  sums.push(digest+'  '+file)
}
await writeFile(dest+'/SHA256SUMS',sums.join('\n')+'\n')

const { checkRegistry } = await import('./registry.mjs')
await checkRegistry({write:true})
await import('./release-check.mjs')

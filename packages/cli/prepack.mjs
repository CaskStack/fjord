import { mkdir, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Flatten all workspace styles so the tarball runs without a build tool or network.
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../css/style.css', import.meta.url))],
  bundle: true,
  write: false,
  minify: true,
})
await mkdir(new URL('./dist/', import.meta.url), { recursive: true })
// Concurrent packing processes should never read a partially written stylesheet.
const temporary = new URL('./dist-' + process.pid + '.tmp', import.meta.url)
await writeFile(temporary, outputFiles[0].contents)
await rename(temporary, new URL('./dist/fjord.css', import.meta.url))

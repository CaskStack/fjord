import { mkdir, writeFile } from 'node:fs/promises'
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
await writeFile(new URL('./dist/fjord.css', import.meta.url), outputFiles[0].contents)

// Ship self-contained ESM entries, keeping React as a peer.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'

const license = await readFile('node_modules/thinking-orbs/LICENSE', 'utf8')
for (const name of ['orbs', 'react']) {
  const entry = 'packages/' + name + '/dist/index.js'
  await build({
    entryPoints: [entry], outfile: entry, allowOverwrite: true,
    format: 'esm', bundle: true, external: ['react', 'react/*'],
    banner: { js: '/*! thinking-orbs\n' + license + '*/' },
  })
}

// Ship self-contained ESM entries, keeping React as a peer.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'

// Share one set of external bindings across the compiled component modules.
// Leave the peer external so applications supply their own React instance.
const reactPeer = {
  name: 'react-peer',
  setup(build) {
    build.onResolve({filter:/^react(\/jsx-runtime)?$/}, ({path, namespace}) =>
      namespace === 'peer' ? {path, external:true} : {path, namespace:'peer'})
    build.onLoad({filter:/.*/, namespace:'peer'}, ({path}) => ({
      contents: path === 'react'
        ? "export {useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState} from 'react'"
        : "export {Fragment, jsx, jsxs} from 'react/jsx-runtime'",
    }))
  },
}

const license = await readFile('node_modules/thinking-orbs/LICENSE', 'utf8')
for (const name of ['orbs', 'react']) {
  const entry = 'packages/' + name + '/dist/index.js'
  await build({
    entryPoints: [entry], outfile: entry, allowOverwrite: true,
    format: 'esm', bundle: true, plugins: [reactPeer],
    banner: { js: '/*! thinking-orbs\n' + license + '*/' },
  })
}

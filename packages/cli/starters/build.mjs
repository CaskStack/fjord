import {build, context} from 'esbuild'
import {copyFile, mkdir} from 'node:fs/promises'

await mkdir('dist', {recursive:true})
for (const path of ['index.html', 'fjord.css', 'theme.css', 'reports.js']) {
  await copyFile(path, 'dist/' + path)
}
const options = {entryPoints:['app.jsx'], outfile:'dist/app.js', bundle:true, jsx:'automatic'}
if (process.argv.includes('--serve')) {
  const app = await context(options)
  await app.watch()
  const {port} = await app.serve({host:'127.0.0.1', servedir:'dist'})
  console.log('Open http://127.0.0.1:' + port)
} else {
  await build({...options, minify:true})
}

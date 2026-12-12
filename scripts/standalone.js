// Keep the normal Vite build for hosting and provide a single file for
// double-click play. Use function replacements to preserve "$" in bundled JS.
import { readFileSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

const read = file => readFileSync(file,'utf8')
const mime = {
  '.woff':'font/woff', '.woff2':'font/woff2', '.glb':'model/gltf-binary',
  '.png':'image/png', '.svg':'image/svg+xml',
}
function embed(file) {
  const type = mime[extname(file)]
  if (!type) throw new Error('Unknown asset type '+file)
  return 'data:'+type+';base64,'+readFileSync(file).toString('base64')
}

const licenses = ['three','@fontsource/barlow','@fontsource/barlow-condensed']
  .map(pkg => pkg+'\n'+read('node_modules/'+pkg+'/LICENSE')).join('\n')
writeFileSync('dist/licenses.txt',licenses)

const html = read('dist/index.html')
  .replace('./mark.svg',()=>embed('dist/mark.svg'))
  .replace('./art/logo.png',()=>embed('dist/art/logo.png'))
  .replace(/<link rel="stylesheet"[^>]+href="([^"]+)">/,(_,file)=>{
    const css = read(join('dist',file)).replace(/url\(([^)]+)\)/g,
      (_,asset)=>'url('+embed(join('dist/assets',asset))+')')
    return '<style>'+css+'</style>'
  })
  .replace(/<script type="module"[^>]+src="([^"]+)"><\/script>/,(_,file)=>{
    const js = read(join('dist',file))
      .replaceAll('./art/shark.png',()=>embed('dist/art/shark.png'))
      .replaceAll('./models/rescue.glb',()=>embed('dist/models/rescue.glb'))
      .replace(/<\/script/gi,'<\\/script')
    return '<script type="module">'+js+'</script>'
  })
  .replace('</body>',()=>'<!--\n'+licenses+'\n-->\n</body>')

if (html.includes('./assets/') || html.includes('./art/') || html.includes('./models/')) {
  throw new Error('Standalone file contains unresolved assets')
}
writeFileSync('dist/Riptide.html',html)
console.log('Standalone game written to dist/Riptide.html')

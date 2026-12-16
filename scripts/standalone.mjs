import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import assert from 'node:assert/strict'
const out = resolve('outputs/01a265c6-34a7-7d02-9300-cb9614dc5f05')
const path = resolve(out, 'Banglog-Plus-Final.html')
const read = (url) => readFileSync('dist' + url, 'utf8')
const mime = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }
function inline(url) {
  const type = mime[extname(url)]
  assert.ok(type)
  return 'data:' + type + ';base64,' + readFileSync('dist' + url).toString('base64')
}
const assets = Object.fromEntries(
  [
    '/logo.svg',
    '/room.webp',
    '/images/demo-before.svg',
    '/images/demo-after.svg',
    ...readdirSync('dist/images')
      .filter((s) => s.endsWith('.webp') && s !== 'home.webp')
      .map((s) => '/images/' + s),
  ].map((url) => [url, inline(url)]),
)
const licenses = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  'lucide-react/LICENSE',
  'qrcode/license',
  'dijkstrajs/LICENSE.md',
  'pretendard/dist/LICENSE.txt',
]
  .map((p) => p + '\n' + readFileSync('node_modules/' + p, 'utf8'))
  .join('\n\n')
const protect = (text) => text.replace(/<\/script/gi, '<\\/script')
const html = read('/index.html')
  .replace(/<link rel="manifest"[^>]+>/g, '')
  .replace(/href="(\/(?:favicon.svg|apple-touch-icon.png))"/g, (_, url) => 'href="' + inline(url) + '"')
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, url) =>
      '<style>' +
      read(url).replace(/url\(["']?(\/assets\/[^"')]+\.woff2)["']?\)/g, (_, f) => 'url(' + inline(f) + ')') +
      '</style>',
  )
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, url) =>
    [
      '<meta name="banglog-demo" content="1">',
      '<script id="banglog-assets" type="application/json">' + JSON.stringify(assets) + '</script>',
      '<script id="licenses" type="text/plain">' + protect(licenses) + '</script>',
      '<script type="module">' + protect(read(url)) + '</script>',
    ].join('\n'),
  )
assert.ok(
  html.includes('name="banglog-demo"') &&
    html.includes('data:font/woff2;base64,') &&
    html.includes('<script type="module">'),
)
assert.doesNotMatch(
  html,
  /(?:href|src)="\/assets\/|(?<!\w)sk-[\w-]{26,}|OPENAI_API_KEY\s*=|\/Users\/jonghyun\//,
)
mkdirSync(out, { recursive: true })
writeFileSync(path, html)
console.log('Portable demo', path, Buffer.byteLength(html), 'bytes')

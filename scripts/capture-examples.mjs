// Only the three bundled illustrations can enter this optional recording.
import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
if (process.argv[2] !== '--live') throw Error('Run with --live to call the configured photo API.')
import { preview } from 'vite'
const app = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
})
try {
  const url = 'http://127.0.0.1:' + app.httpServer.address().port + '/api/'
  const { model, configured } = await (await fetch(url + 'status')).json()
  assert(configured && model === 'gpt-6.3-astra')
  const samples = {}
  for (const kind of ['wallpaper', 'leak', 'drain']) {
    const file = await sharp('public/images/' + kind + '.webp')
      .jpeg({ quality: 92 })
      .toBuffer()
    const start = performance.now()
    const r = await fetch(url + 'diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: 'data:image/jpeg;base64,' + file.toString('base64'),
        language: 'ko',
        consent: true,
      }),
    })
    assert(r.ok, 'HTTP ' + r.status)
    const { diagnosis } = await r.json()
    const ms = Math.round(performance.now() - start)
    console.log(kind, diagnosis.kind, diagnosis.sign, diagnosis.quality, diagnosis.condition, ms)
    assert(
      diagnosis.kind === kind &&
        !diagnosis.urgent &&
        diagnosis.quality === 'clear' &&
        diagnosis.condition !== 'retake',
    )
    samples[kind] = { model, ms, diagnosis }
  }
  await writeFile('src/replay.json', JSON.stringify(samples, null, 2) + '\n')
} finally {
  await app.close()
}

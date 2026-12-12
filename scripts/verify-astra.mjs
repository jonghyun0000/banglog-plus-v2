// Explicit live check with synthetic project images only. No real resident input.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { preview } from 'vite'

if (process.argv[2] !== '--live') throw Error('실제 Astra 사용은 --live를 지정해야 합니다.')
const app = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
})
try {
  const addr = app.httpServer.address()
  assert(addr && typeof addr !== 'string')
  const origin = 'http://127.0.0.1:' + addr.port
  const status = await (await fetch(origin + '/api/status')).json()
  assert.ok(status.configured && status.model === 'gpt-6.3-astra')
  console.log(status.model)
  const cases = [
    { image: 'wallpaper', language: 'es', expected: 'wallpaper', condition: 'clear' },
    { image: 'leak', language: 'ko', expected: 'leak', condition: 'inspect' },
    {
      note: 'Water is dripping through the ceiling light and I can see sparks.',
      language: 'en',
      expected: 'electrical',
    },
  ]
  for (const sample of cases) {
    const request = { consent: true, language: sample.language }
    if (sample.image) {
      const bytes = await sharp('public/images/' + sample.image + '.webp')
        .jpeg({ quality: 92 })
        .toBuffer()
      request.image = 'data:image/jpeg;base64,' + bytes.toString('base64')
    } else {
      request.note = sample.note
    }
    const start = performance.now()
    const resp = await fetch(origin + (sample.image ? '/api/diagnose' : '/api/advice'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    const data = await resp.json()
    const result = data.diagnosis || data.advice
    const observed = sample.image ? result?.kind : result?.emergency
    const match = resp.ok && observed === sample.expected &&
      (sample.image ? result.condition === sample.condition && !result.urgent : result.urgent === true)
    console.log(JSON.stringify({
      status: resp.status, language: sample.language, expected: sample.expected,
      observed, signal: result?.sign || result?.topic, condition: result?.condition, hazard: result?.hazard,
      urgent: !!result?.urgent, ms: Math.round(performance.now() - start), match,
    }))
    if (!match) process.exitCode = 1
  }
} finally {
  await app.close()
}

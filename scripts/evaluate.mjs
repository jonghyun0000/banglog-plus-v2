// Explicit local opt-in. Only the generated examples are used. Never read browser or user files.
import sharp from 'sharp'
import assert from 'node:assert/strict'
if (process.argv[2] !== '--live') throw Error('실제 Astra 사용은 --live를 지정해야 합니다.')
const origin = 'http://127.0.0.1:5276'
const status = await (await fetch(origin + '/api/status')).json()
assert.ok(status.configured && status.model === 'gpt-6.3-astra')
const cases = [
  ['floor', 'floor', 'clear'],
  ['tile', 'tile', 'clear'],
  ['moisture', 'moisture', 'inspect'],
  ['heating', 'heating', 'inspect'],
  ['electric', 'electric', 'inspect'],
  ['wallpaper', 'wallpaper', 'clear'],
  ['leak', 'leak', 'inspect'],
  ['drain', 'drain', 'inspect'],
]
const batch = process.argv.includes('--remaining') ? cases.slice(0, 5) : cases
for (const [idx, [name, expected, condition]] of batch.entries()) {
  if (idx === 5) await new Promise((resolve) => setTimeout(resolve, 61000))
  const bytes = await sharp('public/images/' + name + '.webp')
    .jpeg({ quality: 92 })
    .toBuffer()
  const start = performance.now()
  const resp = await fetch(origin + '/api/diagnose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image: 'data:image/jpeg;base64,' + bytes.toString('base64'),
      language: 'ko',
      consent: true,
    }),
  })
  if (!resp.ok) {
    console.log(JSON.stringify({ name, status: resp.status }))
    continue
  }
  const { diagnosis: d } = await resp.json()
  console.log(
    JSON.stringify({
      name,
      model: status.model,
      ms: Math.round(performance.now() - start),
      sign: d.sign,
      quality: d.quality,
      expected,
      condition,
      observed: d.kind,
      outcome: d.condition,
      urgent: !!d.urgent,
      match: expected === d.kind && condition === d.condition,
    }),
  )
}

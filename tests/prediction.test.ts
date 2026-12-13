import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import sharp from 'sharp'
import { issuePrediction, verifiedPrediction } from '../server/prediction'
import { createDiagnosisHandler } from '../server/diagnosis'
import { processWork } from '../server/work'
import { mac } from '../server/store'
import type { OfficeListing } from '../src/connection'
import type { Room } from '../src/workModel'
import type { Kind } from '../src/guide'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'

const input = {
  city: 'Example City',
  country: 'KR',
  currency: 'KRW',
  scope: 'visit',
  kind: 'leak',
  predicted: 'wallpaper',
  model: 'fixture',
  stats: true,
  trial: false,
  consent: true,
  brief: 'Wall inspection',
} as const
const call = async <T>(action: string, auth: unknown, payload?: unknown) =>
  (await processWork({ action, auth, payload })) as T

test('판독 모델 및 결과에만 연결된 무작위 서명과 동의 조건을 검사한다', () => {
  const proof = issuePrediction(input.model, input.predicted)!
  assert.ok(proof)
  assert.notEqual(proof, issuePrediction(input.model, input.predicted))
  assert.match(verifiedPrediction(input, proof)!, /^[\w-]{24}$/)
  assert.equal(verifiedPrediction(input), undefined)
  assert.equal(verifiedPrediction(input, proof.slice(0, -1) + (proof.endsWith('X') ? 'Y' : 'X')), undefined)
  assert.equal(verifiedPrediction({ ...input, model: 'changed' }, proof), undefined)
  assert.equal(verifiedPrediction({ ...input, predicted: 'leak' }, proof), undefined)
  assert.equal(verifiedPrediction({ ...input, trial: true }, proof), undefined)
  assert.equal(verifiedPrediction({ ...input, stats: false }, proof), undefined)
  assert.equal(issuePrediction('fixture', 'unknown'), undefined)
  const key = process.env.BANGLOG_SECRET!
  try {
    delete process.env.BANGLOG_SECRET
    assert.equal(issuePrediction(input.model, input.predicted), undefined)
    assert.equal(verifiedPrediction(input, proof), undefined)
  } finally {
    process.env.BANGLOG_SECRET = key
  }
})

test('작업실과 관리실 접수에 동일한 판독 ID만 남기고 서명과 업체 노출을 막는다', async () => {
  const prediction = issuePrediction(input.model, input.predicted)!
  const direct = await call<Room>('create', undefined, { ...input, prediction })
  assert.ok(direct.ticket.predictionId)
  assert.equal(direct.ticket.predictionId, verifiedPrediction(input, prediction))
  assert.equal(JSON.stringify(direct).includes(prediction), false)
  const tech = await call<Room>('read', direct.invites!.tech)
  assert.equal(tech.ticket.predictionId, undefined)
  for (const patch of [
    {},
    { prediction, trial: true },
    { prediction, stats: false },
    { prediction, model: 'forged' },
    { prediction, predicted: 'drain' },
  ]) {
    const legacy = await call<Room>('create', undefined, { ...input, ...patch })
    assert.equal(legacy.ticket.predictionId, undefined)
  }
  await assert.rejects(call('create', undefined, { ...input, predictionId: direct.ticket.predictionId }))
  const { city, country, kind, predicted, scope, consent, model, stats, brief } = input
  const unit = await call<OfficeListing>('homeIssue', mac('admin'), {
    office: { country, city, building: 'Test' },
    unit: 'Test 101',
  })
  const request = { kind, predicted, scope, consent, model, stats, brief, prediction }
  const office = await call<Room>('homeSend', unit.units[0].key, { ...request, request: randomUUID() })
  assert.equal(office.ticket.predictionId, direct.ticket.predictionId)
  assert.equal(JSON.stringify(office).includes(prediction), false)
  const changed = await call<Room>('homeSend', unit.units[0].key, {
    ...request,
    predicted: 'drain',
    request: randomUUID(),
  })
  assert.equal(changed.ticket.predictionId, undefined)
})

test('분석 응답에만 판독 서명을 발급한다. 사진과 텍스트 결과를 서명하고 긴급 우선 분기를 제외한다', async (t) => {
  let output: object = {}
  const server = createServer(
    createDiagnosisHandler({
      apiKey: 'unit-test-only',
      transport: async () =>
        Response.json({
          id: 'resp_fixture',
          status: 'completed',
          output: [
            {
              type: 'message',
              role: 'assistant',
              status: 'completed',
              id: 'msg_fixture',
              content: [{ type: 'output_text', text: JSON.stringify(output), annotations: [] }],
            },
          ],
        }),
    }),
  )
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const post = async (path: string, data: object) => {
    const res = await fetch('http://127.0.0.1:' + address.port + '/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, consent: true }),
    })
    assert.equal(res.status, 200)
    return (await res.json()) as {
      advice: { kind: Kind }
      diagnosis: { kind: Kind }
      model: string
      prediction?: string
    }
  }
  output = {
    quality: 'clear',
    sign: 'wallpaper_tear',
    hazard: 'none',
    reported: 'none',
    tone: '베이지',
    texture: '잔엠보',
    box: { x: 60, y: 20, width: 24, height: 10 },
  }
  const image =
    'data:image/jpeg;base64,' +
    (await sharp('public/images/wallpaper.webp').resize(120, 90).jpeg().toBuffer()).toString('base64')
  const photo = await post('diagnose', { image })
  assert.ok(
    verifiedPrediction(
      { model: photo.model, predicted: photo.diagnosis.kind, stats: true },
      photo.prediction,
    ),
  )
  output = { topic: 'leak', hazard: 'none', area: '거실', pattern: '반복' }
  const advice = await post('advice', { note: '거실 벽에 물이 새요' })
  assert.ok(
    verifiedPrediction(
      { model: advice.model, predicted: advice.advice.kind, stats: true },
      advice.prediction,
    ),
  )
  const override = await post('advice', { note: '전등에서 물이 떨어져요' })
  assert.equal(override.prediction, undefined)
})

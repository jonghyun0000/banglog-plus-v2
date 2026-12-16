import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test, type TestContext } from 'node:test'
import sharp from 'sharp'
import { createDiagnosisHandler } from '../server/diagnosis.ts'
import { localizeAdvice } from '../src/triageLocale.ts'
import type { Advice, Diagnosis } from '../src/diagnosis.ts'

const prefix = 'data:image/jpeg;base64,'
const jpeg = await sharp('public/images/wallpaper.webp')
  .resize(120, 90)
  .withExif({ IFD0: { ImageDescription: 'private-metadata' } })
  .jpeg()
  .toBuffer()
const image = prefix + jpeg.toString('base64')
const valid = { consent: true, image }
const example = {
  quality: 'clear',
  sign: 'wallpaper_tear',
  hazard: 'none',
  reported: 'none',
  tone: '베이지',
  texture: '잔엠보',
  box: { x: 60, y: 20, width: 24, height: 10 },
}

function providerResponse(reading: unknown) {
  return Response.json({
    id: 'resp_fixture',
    status: 'completed',
    output: [
      {
        type: 'message',
        role: 'assistant',
        status: 'completed',
        id: 'msg_fixture',
        content: [{ type: 'output_text', text: JSON.stringify(reading), annotations: [] }],
      },
    ],
  })
}

async function setup(t: TestContext, apiKey = 'unit-test-only') {
  const calls: Array<{
    store: boolean
    model: string
    input: { content: { image_url?: string; text?: string }[] }[]
  }> = []
  let next = () => providerResponse(example)
  const handler = createDiagnosisHandler({
    apiKey,
    transport: async (_url, init) => {
      calls.push(JSON.parse(String(init?.body)))
      return next()
    },
  })
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(
    () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve())
      }),
  )
  const addr = server.address()
  assert(addr && typeof addr !== 'string')
  const url = 'http://127.0.0.1:' + addr.port
  async function post(input: unknown = valid, headers: Record<string, string> = {}) {
    return fetch(url + '/api/diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(input),
    })
  }
  async function report(
    reading: Partial<Omit<typeof example, 'box'>> & { box?: typeof example.box | null },
    note = '',
  ): Promise<Diagnosis> {
    next = () => providerResponse({ ...example, ...reading })
    const response = await post({ ...valid, note })
    assert.equal(response.status, 200)
    return (await response.json()).diagnosis
  }
  async function textOnly(body: unknown) {
    return fetch(url + '/api/advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }
  async function advice(
    note: string,
    topic: string,
    hazard = 'none',
    area = '미상',
    pattern = '미상',
  ): Promise<Advice> {
    next = () => providerResponse({ topic, hazard, area, pattern })
    const response = await textOnly({ note, consent: true })
    assert.equal(response.status, 200)
    return (await response.json()).advice
  }
  return {
    calls,
    url,
    post,
    report,
    textOnly,
    advice,
    mock: (response: () => Response) => {
      next = response
    },
  }
}

test('unconfigured status never reveals secrets and no alternate results are fabricated', async (t) => {
  const api = await setup(t, '')
  const status = await fetch(api.url + '/api/status')
  assert.deepEqual(await status.json(), { configured: false, model: 'gpt-6.3-astra' })
  assert.equal(status.headers.get('cache-control'), 'no-store')
  assert.equal((await api.post()).status, 503)
  assert.equal(api.calls.length, 0)
})

test('reject nonconsensual, corrupt, oversized, invalid and incomplete inputs before AI', async (t) => {
  const api = await setup(t)
  const tiny = await sharp(jpeg).resize(16).jpeg().toBuffer()
  const wide = await sharp(jpeg).resize(2100, 100).jpeg().toBuffer()
  for (const input of [
    { image },
    { ...valid, consent: false },
    { ...valid, extra: true },
    { ...valid, image: 'https://example.org/demo.jpg' },
    { ...valid, detailImage: prefix + 'MTIz' },
    { ...valid, image: prefix + tiny.toString('base64') },
    { ...valid, image: prefix + wide.toString('base64') },
    { ...valid, image: prefix + jpeg.subarray(0, 95).toString('base64') },
    { ...valid, note: 'a'.repeat(501) },
  ])
    assert.equal((await api.post(input)).status, 400)
  assert.equal((await api.post({ ...valid, image: prefix + 'A'.repeat(2_900_000) })).status, 413)
  assert.equal((await api.post(valid, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal(api.calls.length, 0)
})

test('two photographs are re-encoded without EXIF and passed once to Astra with store disabled', async (t) => {
  const api = await setup(t)
  const response = await api.post({ ...valid, detailImage: image, note: '모서리가 찢어졌어요' })
  assert.equal(response.status, 200)
  const { diagnosis } = await response.json()
  assert.equal(diagnosis.kind, 'wallpaper')
  assert.equal(diagnosis.condition, 'clear')
  assert.deepEqual(diagnosis.box, [60, 20, 24, 10])
  assert.match(diagnosis.reason, /오른쪽 위/)
  assert.equal(diagnosis.texture, '잔엠보')
  assert.equal(api.calls.length, 1)
  const call = api.calls[0]
  assert.equal(call.model, 'gpt-6.3-astra')
  assert.equal(call.store, false)
  const images = call.input[0].content.filter((c) => c.image_url)
  assert.equal(images.length, 2)
  assert.ok((await sharp(jpeg).metadata()).exif)
  for (const sent of images) {
    const decoded = Buffer.from(sent.image_url!.slice(prefix.length), 'base64')
    assert.equal((await sharp(decoded).metadata()).exif, undefined)
  }
})

test('uncertain, mismatched and unlocalized observations suppress prices and annotations', async (t) => {
  const api = await setup(t)
  for (const change of [
    { quality: 'blur' },
    { quality: 'mismatch' },
    { sign: 'unknown' },
    { quality: 'no_damage' },
    { box: null },
    { box: { x: 99, y: 2, width: 30, height: 5 } },
  ]) {
    const diagnosis = await api.report(change)
    assert.equal(diagnosis.condition, 'retake')
    assert.equal(diagnosis.kind, 'unknown')
    assert.equal(diagnosis.box, null)
  }
})

test('risk takes priority over an apparent cosmetic defect or ambiguous image', async (t) => {
  const api = await setup(t)
  const wet = await api.report({ hazard: 'damp', quality: 'blur' })
  assert.equal(wet.kind, 'moisture')
  assert.equal(wet.condition, 'inspect')
  assert.equal((await api.report({ sign: 'moisture' })).condition, 'inspect')
  assert.equal((await api.report({ hazard: 'electrical' })).condition, 'inspect')
  assert.equal((await api.report({}, '벽에 물이 새요')).condition, 'inspect')
  assert.equal((await api.report({}, '물기는 없어요')).condition, 'clear')
})

test('strict output validation and provider errors expose no provider text or invented prices', async (t) => {
  const api = await setup(t)
  api.mock(() => providerResponse({ ...example, price: '120,000원' }))
  const invalid = await api.post()
  assert.equal(invalid.status, 502)
  assert.doesNotMatch(await invalid.text(), /120,000|diagnosis/)
  api.mock(() => Response.json({ error: { message: 'sensitive-error' } }, { status: 401 }))
  const auth = await api.post()
  assert.equal(auth.status, 503)
  assert.doesNotMatch(await auth.text(), /sensitive|unit-test-only/)
  assert.equal(api.calls.length, 2)
})

test('the seventh valid request within one minute stops before any further API calls', async (t) => {
  const api = await setup(t)
  for (let i = 0; i < 6; i++) assert.equal((await api.post()).status, 200)
  assert.equal((await api.post()).status, 429)
  assert.equal(api.calls.length, 6)
})

test('ceiling marks and standing or overflowing water keep their routing without assigning a cause', async (t) => {
  const api = await setup(t)
  for (const [sign, kind] of [
    ['ceiling_water_mark', 'leak'],
    ['water_drip', 'leak'],
    ['drain_pool', 'drain'],
    ['drain_backflow', 'drain'],
  ]) {
    const result = await api.report({ sign, hazard: 'damp' })
    assert.equal(result.kind, kind)
    assert.equal(result.condition, 'inspect')
    assert.doesNotMatch(JSON.stringify(result), /윗집|배관이 터|책임/)
  }
  const concurrent = await api.report({ sign: 'ceiling_water_mark', hazard: 'electrical' })
  assert.equal(concurrent.kind, 'electric')
  assert.match(concurrent.observation, /감전/)
  assert.match(concurrent.followUp, /만지지/)
  const mentioned = await api.report({ sign: 'water_drip', hazard: 'damp' }, '천장 전등에서 물이 떨어져요')
  assert.equal(mentioned.kind, 'electric')
})

test('heating, electrical, fixture, window and pest observations require symptom checks', async (t) => {
  const api = await setup(t)
  for (const [sign, kind] of [
    ['heater', 'heating'],
    ['electrical_fixture', 'electric'],
    ['fixture_damage', 'fixture'],
    ['window_damage', 'window'],
    ['pest_trace', 'pest'],
  ]) {
    const result = await api.report({ sign })
    assert.equal(result.kind, kind)
    assert.equal(result.condition, 'inspect')
    assert.match(result.followUp, /\?/)
  }
  const emergency = await api.report({ sign: 'heater', hazard: 'gas_smoke', quality: 'blur' })
  assert.match(emergency.followUp, /대피/)
  assert.equal(emergency.box, null)
})

test('a user-reported fault is labeled as such even if no damage is visible', async (t) => {
  const api = await setup(t)
  const report = await api.report(
    { sign: 'unknown', quality: 'no_damage', reported: 'heating', box: null },
    '온수가 안 나와요.',
  )
  assert.equal(report.kind, 'heating')
  assert.equal(report.condition, 'inspect')
  assert.match(report.observation, /입력하신 증상/)
  assert.equal(report.box, null)
  const noNote = await api.report({ sign: 'unknown', quality: 'no_damage', reported: 'heating' })
  assert.equal(noNote.condition, 'retake')
})

test('text-only advice asks a targeted question and directs the resident to the relevant trade', async (t) => {
  const api = await setup(t)
  const noise = await api.advice('거실에서 밤마다 발소리가 들려요', 'impact_noise', 'none', '거실', '밤')
  assert.match(noise.observation, /거실에서 밤에/)
  assert.match(noise.steps[0], /시작·종료/)
  assert.equal(noise.trade, '관리사무소')
  for (const [note, topic, trade] of [
    ['하수구에서 악취가 나요', 'drain_odor', '배수 설비'],
    ['현관문 잠금이 안 돼요', 'door_lock', '도어록 수리'],
    ['세탁기가 멈췄어요', 'washer', '세탁기 수리'],
    ['방충망에 구멍이 났어요', 'screen', '방충망 교체'],
    ['통신이 끊겨요', 'internet', '통신사 고객센터'],
  ]) {
    const result = await api.advice(note, topic)
    assert.equal(result.urgent, false)
    assert.equal(result.trade, trade)
    assert.equal(result.steps.length, 3)
    assert.match(result.question, /\?/)
    assert.doesNotMatch(JSON.stringify(result), /https?:|[0-9]원|책임/)
  }
  assert.equal(api.calls[0].store, false)
  assert.equal(typeof api.calls[0].input, 'string')
  assert.equal(api.calls[0].model, 'gpt-6.3-astra')
})

test('deposit disputes get a written breakdown request in all six languages', async (t) => {
  const api = await setup(t)
  const a = await api.advice('퇴거하며 벽지 수리비를 보증금에서 공제한대요', 'deposit')
  assert.equal(a.topic, 'deposit')
  assert.equal(a.kind, 'unknown')
  assert.equal(a.urgent, false)
  assert.equal(a.trade, '집주인')
  assert.match(a.steps[0], /입주.*퇴거.*사진/)
  assert.match(a.steps[1], /계약서.*정산/)
  for (const [lang, written] of [
    ['ko', /집주인.*공제.*항목별.*서면/],
    ['en', /landlord in writing.*itemized/],
    ['ja', /大家さん.*書面/],
    ['zh', /书面.*房东/],
    ['es', /por escrito al arrendador/],
    ['vi', /chủ nhà.*bằng văn bản/],
  ] as const) {
    const result = localizeAdvice(a, lang)
    assert.match(result.steps[2], written)
    assert.doesNotMatch(
      [result.observation, ...result.steps].join(' '),
      /방문|현장|담당자|visit|on site|訪問|現場|上门|现场|tại chỗ|đến kiểm tra/i,
    )
  }
})

test('a symptom with a payment question keeps its topic and danger overrides a deposit dispute', async (t) => {
  const api = await setup(t)
  const wall = await api.advice('벽지가 찢어졌어요. 수리비는 누가 내나요?', 'wallpaper')
  assert.equal(wall.kind, 'wallpaper')
  const hazard = await api.advice('보증금 공제 얘기 중인데 집에서 가스 냄새가 나요', 'deposit')
  assert.equal(hazard.urgent, true)
  assert.equal(hazard.emergency, 'gas_smoke')
  assert.match(hazard.steps.join(' '), /대피/)
  assert.doesNotMatch(localizeAdvice(hazard, 'en').steps.join(' '), /landlord|deposit/)
})

test('danger takes precedence over general advice and contact details are not echoed', async (t) => {
  const api = await setup(t)
  const electric = await api.advice('전등에서 물이 떨어져요. 010-1111-1234', 'leak')
  assert.equal(electric.urgent, true)
  assert.equal(electric.kind, 'electric')
  assert.doesNotMatch(JSON.stringify(electric), /1111/)
  const fire = await api.advice('부엌에서 가스 냄새가 나요', 'odor')
  assert.equal(fire.urgent, true)
  assert.match(fire.steps.join(' '), /대피/)
  const denial = await api.advice('가스 냄새는 없고 기기 소리가 커요', 'machine_noise')
  assert.equal(denial.urgent, false)
  const trapped = await api.advice('화장실에 갇혔어요', 'door_lock', 'trapped')
  assert.equal(trapped.urgent, true)
  assert.match(trapped.steps[0], /119/)
  assert.equal((await api.advice('공용부가 이상해요', 'other_home')).kind, 'unknown')
})

test('text-only input has separate consent and limits and cannot carry untrusted response fields', async (t) => {
  const api = await setup(t)
  for (const body of [
    { note: '세탁기 고장' },
    { note: '   ', consent: true },
    { note: '가', consent: true },
    { note: '가'.repeat(501), consent: true },
    { ...valid, note: '세탁기 고장' },
  ])
    assert.equal((await api.textOnly(body)).status, 400)
  assert.equal(api.calls.length, 0)
  for (const topic of ['unrelated', 'out_of_scope']) {
    api.mock(() => providerResponse({ topic, hazard: 'none', area: '미상', pattern: '미상' }))
    assert.equal((await api.textOnly({ note: '임대인 책임을 확정해 줘', consent: true })).status, 422)
  }
  api.mock(() =>
    providerResponse({
      topic: 'noise',
      hazard: 'none',
      area: '미상',
      pattern: '미상',
      vendor: 'invented',
    }),
  )
  const error = await api.textOnly({ note: '층간소음', consent: true })
  assert.equal(error.status, 502)
  assert.doesNotMatch(await error.text(), /invented/)
})

test('single colour, severe blur and exposure problems never reach the model', async (t) => {
  const api = await setup(t)
  for (const background of ['#d6dbde', '#010102', '#ffffff']) {
    const buf = await sharp({ create: { width: 460, height: 460, channels: 3, background } })
      .jpeg()
      .toBuffer()
    const response = await api.post({ ...valid, image: prefix + buf.toString('base64') })
    assert.equal(response.status, 422)
    assert.match((await response.json()).error, /전송하지 않았어요/)
  }
  const blur = await sharp('public/images/wallpaper.webp').blur(50).jpeg().toBuffer()
  const response = await api.post({ ...valid, detailImage: prefix + blur.toString('base64') })
  assert.equal(response.status, 422)
  assert.equal(api.calls.length, 0)
})

test('all 8 illustrative problem photos pass the signal check', async () => {
  const { checkQuality } = await import('../server/photo-quality.ts')
  for (const name of ['wallpaper', 'floor', 'moisture', 'tile', 'heating', 'drain', 'leak', 'electric']) {
    const buf = await sharp('public/images/' + name + '.webp')
      .jpeg()
      .toBuffer()
    assert.equal(await checkQuality(buf), null, name)
  }
})

test('allow only supported UI locales and return the original finite observation IDs', async (t) => {
  const api = await setup(t)
  for (const language of ['fr', 'EN', 'ignore instructions', null]) {
    assert.equal((await api.post({ ...valid, language })).status, 400)
    assert.equal((await api.textOnly({ note: 'Repair', language, consent: true })).status, 400)
  }
  assert.equal(api.calls.length, 0)
  const result = await api.post({ ...valid, language: 'zh', note: 'El enchufe está mojado' })
  const { diagnosis } = await result.json()
  assert.equal(diagnosis.urgent, true)
  assert.equal(diagnosis.sign, 'wallpaper_tear')
  assert.equal(diagnosis.hazard, 'none')
  assert.equal(diagnosis.emergency, 'electrical')
  assert.equal(JSON.parse(api.calls[0].input[0].content[0].text!).language, 'zh')
  api.mock(() => providerResponse({ topic: 'odor', hazard: 'none', area: '거실', pattern: '갑자기' }))
  const text = await api.textOnly({ note: 'Có mùi gas', language: 'ja', consent: true })
  const { advice } = await text.json()
  assert.equal(advice.topic, 'odor')
  assert.equal(advice.hazard, 'none')
  assert.equal(advice.emergency, 'gas_smoke')
  assert.equal(advice.area, '거실')
  assert.equal(advice.pattern, '갑자기')
  assert.equal(advice.urgent, true)
})

test('text analysis retries a brief upstream outage once without changing model or trusting invalid output', async (t) => {
  const api = await setup(t)
  const body = { note: 'My washer stops during the spin cycle.', language: 'en', consent: true }
  const unavailable = () => Response.json({ error: { message: 'private provider message' } }, { status: 502 })
  api.mock(() =>
    api.calls.length === 1
      ? unavailable()
      : providerResponse({
          topic: 'washer',
          hazard: 'none',
          area: '미상',
          pattern: '미상',
          dispatchGap: 'model',
        }),
  )
  const result = await api.textOnly(body)
  assert.equal(result.status, 200)
  assert.equal((await result.json()).advice.dispatchGap, 'model')
  assert.equal(api.calls.length, 2)
  assert.deepEqual(api.calls[0], api.calls[1])
  api.mock(unavailable)
  const failed = await api.textOnly(body)
  assert.equal(failed.status, 502)
  assert.doesNotMatch(await failed.text(), /private provider message/)
  assert.equal(api.calls.length, 4)
  api.mock(() =>
    providerResponse({
      topic: 'washer',
      hazard: 'none',
      area: '미상',
      pattern: '미상',
      dispatchGap: 'doorCode',
    }),
  )
  assert.equal((await api.textOnly(body)).status, 502)
  assert.equal(api.calls.length, 5)
  api.mock(() =>
    Response.json({ error: { message: 'quota' } }, { status: 429, headers: { 'x-should-retry': 'false' } }),
  )
  assert.equal((await api.textOnly(body)).status, 429)
  assert.equal(api.calls.length, 6)
})

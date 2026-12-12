import { test, type TestContext } from 'node:test'
import { once } from 'node:events'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { createEstimateHandler } from '../server/estimate'
import { EstimateTools, bidText, sampleText } from '../src/EstimateTools'
import { checkEstimate, prepareQuote, type Estimate } from '../src/EstimateTypes'
import { checkQuotes } from '../src/quoteCheck'
import { langs, makeLocale, LocaleContext } from '../src/locale'
import { example } from '../src/state'

const quote: Estimate = {
  provider: 'Test Crafts',
  currency: 'USD',
  total: '70.35',
  taxes: 'included',
  complete: true,
  lines: [
    { item: 'prep', amount: '20', label: 'Remove', status: 'included' },
    { item: 'labor', amount: '30.25', label: 'Work', status: 'included' },
    { item: 'material', amount: '20.10', label: 'Paper', status: 'included' },
    { item: 'clean', amount: '7.50', label: 'Disposal', status: 'extra' },
  ],
}
async function fixture(ctx: TestContext) {
  const capture: string[] = []
  let expected: unknown = { ...quote, quote: true }
  const api = createEstimateHandler({
    apiKey: 'fixture-only',
    transport: async (_, init) => {
      capture.push(String(init!.body))
      return Response.json({
        status: 'completed',
        id: 'resp_fixture',
        output: [
          {
            type: 'message',
            role: 'assistant',
            status: 'completed',
            id: 'msg_fixture',
            content: [{ type: 'output_text', text: JSON.stringify(expected), annotations: [] }],
          },
        ],
      })
    },
  })
  const server = createServer(api)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  ctx.after(
    () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve())
      }),
  )
  const addr = server.address()
  assert(addr && typeof addr !== 'string')
  return {
    capture,
    respond: (out: unknown) => {
      expected = out
    },
    post: (file: string, consent = true) =>
      fetch('http://127.0.0.1:' + addr.port + '/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent, file }),
      }),
  }
}
const pdf = (s: string) => 'data:application/pdf;base64,' + Buffer.from(s).toString('base64')
const valid = pdf('%PDF-1.4\n<</Type /Page>>\n%%EOF')
test('견적서 분석은 전송 동의를 확인하고 잘못된 첨부를 차단한다', async (ctx) => {
  const f = await fixture(ctx)
  for (const res of [
    await f.post(valid, false),
    await f.post(pdf('not a PDF')),
    await f.post(pdf('%PDF-1.4\n/Count 6\n%%EOF')),
    await f.post('data:image/jpeg;base64,YWJj'),
  ])
    assert.equal(res.status, 400)
  assert.equal(f.capture.length, 0)
  const res = await f.post(valid)
  assert.equal(res.status, 200)
  assert.deepEqual((await res.json()).estimate, quote)
  const sent = JSON.parse(f.capture[0])
  assert.equal(sent.store, false)
  assert.equal(sent.input[0].content[1].file_data, valid)
})
test('사진 메타데이터 제거, 검증 실패 시 금액·업체 정보 제외', async (ctx) => {
  const f = await fixture(ctx)
  const encoded = await sharp('public/images/tile.webp')
    .withExif({ IFD0: { ImageDescription: 'private-tag' } })
    .jpeg()
    .toBuffer()
  const res = await f.post('data:image/jpeg;base64,' + encoded.toString('base64'))
  assert.equal(res.status, 200)
  const uri = JSON.parse(f.capture[0]).input[0].content[1].image_url
  assert.equal(Buffer.from(uri.split(',')[1], 'base64').includes('private-tag'), false)
  for (const input of [{ total: '1,000' }, { quote: false }, { currency: 'ZZZ' }]) {
    f.respond({ ...quote, quote: true, ...input })
    const failed = await f.post(valid)
    assert.equal(failed.status, 422)
    assert.doesNotMatch(await failed.text(), /Test Crafts|70.35/)
  }
})
test('과금 포함 여부, 단위, 중복, 금액 불일치, 모호한 항목과 비교 한도를 검증', () => {
  const e = example('wallpaper')
  assert.equal(prepareQuote(e, 'KR', 'KRW', quote), null)
  assert.equal(prepareQuote(e, 'KR', 'KRW', { ...quote, currency: 'KRW' }), null)
  const row = prepareQuote(e, 'US', 'USD', quote)
  assert.ok(row)
  assert.equal(checkEstimate(quote).mismatch, false)
  assert.equal(checkEstimate({ ...quote, total: '71' }).mismatch, true)
  assert.equal(checkEstimate({ ...quote, total: '71', complete: false }).mismatch, false)
  assert.equal(checkEstimate({ ...quote, lines: [...quote.lines, quote.lines[2]] }).duplicate, true)
  assert.equal(checkQuotes({ ...e, quotes: [row] }, 'US', 'USD').results[0].total, 77.85)
  const uncertainTax = prepareQuote(e, 'US', 'USD', { ...quote, taxes: 'unknown' })!
  assert.equal(checkQuotes({ ...e, quotes: [uncertainTax] }, 'US', 'USD').results[0].total, null)
  uncertainTax.review!.outside = '2.50'
  assert.equal(checkQuotes({ ...e, quotes: [uncertainTax] }, 'US', 'USD').results[0].total, 80.35)
  const unmatched = prepareQuote(e, 'US', 'USD', {
    ...quote,
    lines: [...quote.lines, { item: 'visit', label: 'Travel', status: 'extra', amount: '50' }],
  })!
  assert.equal(checkQuotes({ ...e, quotes: [unmatched] }, 'US', 'USD').results[0].total, null)
  const incomplete = prepareQuote(e, 'US', 'USD', { ...quote, lines: [...quote.lines, quote.lines[3]] })!
  assert.equal(checkQuotes({ ...e, quotes: [incomplete] }, 'US', 'USD').results[0].total, null)
  assert.equal(prepareQuote({ ...e, quotes: [row, row, row, row] }, 'US', 'USD', quote), null)
})
test('견적 및 견본 요청은 방문 준비 항목과 언어를 반영하고 개인 기록과 위험 사례를 제외', () => {
  const e = {
    ...example('wallpaper'),
    visitPrep: { trade: 'wallpaper', part: 'Paper-R3', slot: '11AM' },
    memo: 'PRIVATE',
    room: 'PRIVATE',
    note: 'PRIVATE',
  }
  for (const lang of langs) {
    const brief = bidText(e, lang, 'US')
    assert.match(brief, /Paper-R3/)
    assert.match(brief, /11AM/)
    assert.doesNotMatch(brief, /PRIVATE/)
    const sample = sampleText(e, lang, 'KR')
    assert.match(sample, /Paper-R3/)
    assert.doesNotMatch(sample, /PRIVATE|11AM/)
    assert.doesNotMatch(sampleText(e, lang, 'US'), /\d{5}-\d{2}/)
    const render = (note: string) =>
      renderToStaticMarkup(
        createElement(
          LocaleContext.Provider,
          { value: makeLocale(lang, 'US', () => {}) },
          createElement(EstimateTools, { e: { ...e, note }, change: () => {} }),
        ),
      )
    const ui = render('')
    assert.match(ui, /application\/pdf/)
    if (lang !== 'ko') assert.doesNotMatch(ui.replaceAll('한국어', ''), /[가-힣]/)
    assert.equal(render('콘센트에 물이 들어갔어요'), '')
  }
})

test('실물 견본 최대 3개, 발송 후 선택 고정, 배송 데이터와 미확인 값은 공유에서 제외', async () => {
  const { preferredSamples, toggleSample } = await import('../src/EstimateSamples')
  const { wallpapers } = await import('../src/pricing')
  const [a, b, c, d] = wallpapers
  const draft: import('../src/EstimateTypes').SampleRequest = { country: 'KR', ids: [], stage: 'draft' }
  const selected = [a, b, c, d].reduce((r, w) => toggleSample(r, w.id), draft)
  assert.deepEqual(selected.ids, [a.id, b.id, c.id])
  assert.deepEqual(toggleSample(selected, b.id).ids, [a.id, c.id])
  const samples = {
    ...selected,
    stage: 'shipped' as const,
    carrier: 'PRIVATE-CARRIER',
    tracking: 'PRIVATE-123',
  }
  assert.equal(toggleSample(samples, a.id), samples)
  const e = { ...example('wallpaper'), visitPrep: { trade: 'wallpaper', samples } }
  for (const l of langs) {
    for (const brief of [bidText(e, l, 'KR'), sampleText(e, l, 'KR')]) {
      assert.ok(brief.includes(a.code) && brief.includes(b.code) && brief.includes(c.code))
      assert.ok(!brief.includes(d.code))
      assert.doesNotMatch(brief, /PRIVATE/)
    }
    assert.equal(preferredSamples(e, 'US', l), '')
    assert.equal(preferredSamples({ ...e, answer: 1 }, 'KR', l), '')
    const arrived = {
      ...e,
      visitPrep: { trade: 'wallpaper', samples: { ...samples, stage: 'arrived' as const, match: b.id } },
    }
    assert.ok(preferredSamples(arrived, 'KR', l).includes(b.code))
    assert.ok(!preferredSamples(arrived, 'KR', l).includes(a.code))
    const tile = {
      ...example('tile'),
      answer: 0,
      visitPrep: { trade: 'tile', samples: { ...samples, country: 'US', ids: ['tone-민트', 'PRIVATE'] } },
    }
    assert.match(preferredSamples(tile, 'US', l), /#c2e5d8/)
    assert.doesNotMatch(preferredSamples(tile, 'US', l), /PRIVATE/)
  }
})

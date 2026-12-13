import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EventEmitter } from 'node:events'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { createDocumentHandler, readAsset, readReceipt } from '../server/documentScan'
import { assetDraft } from '../src/documentScan'
import { ScanAsset, ScanReceipt } from '../src/ScanAsset'
import { langs, LocaleContext, makeLocale } from '../src/locale'

const product = {
  status: 'one',
  kind: 'wallpaper',
  name: 'Paper A',
  code: 'LX 123-45',
  provider: 'Example Materials',
  room: 'Living room',
  purchased: '2025-04-21',
  warranty: '2027-04-21',
}
const receipt = {
  status: 'paid',
  amount: '120.50',
  currency: 'USD',
  date: '2025-04-23',
  provider: 'Example Inc.',
}

test('자재 자동 입력은 읽은 필드만 채우고 없는 보증일·구매일·점검일을 계산하지 않는다', () => {
  const result = readAsset(product)
  assert.ok(result)
  const draft = assetDraft(result)
  assert.equal(draft.code, product.code)
  assert.equal(draft.purchased, product.purchased)
  assert.equal(draft.warranty, product.warranty)
  assert.equal(draft.room, product.room)
  const minimal = readAsset({
    ...product,
    name: null,
    room: null,
    purchased: null,
    warranty: null,
    provider: null,
  })
  assert.ok(minimal)
  const incomplete = assetDraft(minimal)
  assert.equal(incomplete.name, product.code)
  for (const field of ['room', 'purchased', 'warranty', 'provider', 'next'] as const)
    assert.equal(incomplete[field], '')
  for (const invalid of [
    { status: 'ambiguous' },
    { status: 'unrelated' },
    { kind: 'a' },
    { warranty: '2026-02-29' },
    { warranty: '2025-01-01' },
    { purchased: '4900-02-28' },
    { name: null, code: null },
    { code: 'https://example.com' },
    { provider: '010-1234-5678' },
    { room: 'x\nurl' },
    { provider: 'x'.repeat(86) },
  ])
    assert.equal(readAsset({ ...product, ...invalid }), null)
})

test('최종 결제가 확인되지 않은 자료와 통화별 소수점·날짜가 잘못된 금액을 거른다', () => {
  assert.deepEqual(readReceipt(receipt), {
    amount: 120.5,
    currency: 'USD',
    date: receipt.date,
    provider: receipt.provider,
  })
  assert.deepEqual(
    readReceipt({ ...receipt, currency: 'KRW', amount: '95000', date: null, provider: null }),
    { amount: 95000, currency: 'KRW' },
  )
  assert.equal(readReceipt({ ...receipt, currency: 'KWD', amount: '1.234' })?.amount, 1.234)
  for (const invalid of [
    { status: 'unpaid' },
    { status: 'partial' },
    { status: 'ambiguous' },
    { status: 'unrelated' },
    { currency: null },
    { currency: 'ZZZ' },
    { currency: 'KRW' },
    { amount: '1.234' },
    { amount: '-50' },
    { amount: '0' },
    { amount: '1e3' },
    { amount: '1,500' },
    { amount: null },
    { date: '2025-02-29' },
    { date: '2099-11-02' },
    { provider: 'name@example.org' },
  ])
    assert.equal(readReceipt({ ...receipt, ...invalid }), null)
})

function fixture(quota = true) {
  const sends: string[] = []
  let expected: unknown = product
  let count = 0
  const handler = createDocumentHandler({
    apiKey: 'fixture-only',
    reserveQuota: async () => {
      count++
      return quota
    },
    transport: async (_, init) => {
      sends.push(String(init?.body))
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
  return {
    sends,
    attempts: () => count,
    set: (data: unknown) => {
      expected = data
    },
    run: async (payload: object, site = 'same-origin') => {
      let status = 0,
        body = ''
      const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(payload))]), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'sec-fetch-site': site },
      })
      const res = Object.assign(new EventEmitter(), {
        writeHead(code: number) {
          status = code
        },
        end(content: string) {
          body = content
        },
      })
      await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse)
      return { status, body }
    },
  }
}

const pdf = (contents: string) => 'data:application/pdf;base64,' + Buffer.from(contents).toString('base64')
const file = pdf('%PDF-1.4\n<</Type /Page>>\n%%EOF')
const request = { purpose: 'asset', consent: true, file }
test('동의·원본 파일·요청 목적 검증 후에만 분석 예산을 사용한다', async () => {
  const f = fixture(false)
  assert.equal((await f.run(request, 'cross-site')).status, 403)
  for (const patch of [
    { consent: false },
    { purpose: 'other' },
    { file: 'data:image/jpeg;base64,YWJj' },
    { file: pdf('%PDF-1.4\n/Count 6\n%%EOF') },
    { file: pdf('%PDF-1.4\n/JavaScript\n%%EOF') },
    { file: pdf('not a PDF') },
    { extra: true },
  ])
    assert.equal((await f.run({ ...request, ...patch })).status, 400)
  assert.equal(f.attempts(), 0)
  assert.equal((await f.run(request)).status, 429)
  assert.equal(f.attempts(), 1)
  assert.equal(f.sends.length, 0)
})

test('서버는 원본과 모델의 임의 출력을 반환하지 않고 자재와 실제 결제액을 별도로 취급한다', async () => {
  const f = fixture()
  const result = await f.run(request)
  assert.equal(result.status, 200)
  assert.deepEqual(JSON.parse(result.body).asset, readAsset(product))
  assert.ok(!result.body.includes('base64'))
  const sent = JSON.parse(f.sends[0])
  assert.equal(sent.store, false)
  assert.equal(sent.input[0].content[1].file_data, file)
  assert.equal(sent.input[0].content[1].filename, 'document.pdf')
  f.set(receipt)
  const encoded = await sharp('public/images/tile.webp')
    .withExif({ IFD0: { ImageDescription: 'private-tag' } })
    .jpeg()
    .toBuffer()
  const payment = await f.run({
    ...request,
    purpose: 'receipt',
    file: 'data:image/jpeg;base64,' + encoded.toString('base64'),
  })
  assert.equal(payment.status, 200)
  assert.deepEqual(JSON.parse(payment.body).receipt, readReceipt(receipt))
  const image = JSON.parse(f.sends[1]).input[0].content[1].image_url
  assert.ok(!Buffer.from(image.split(',')[1], 'base64').includes('private-tag'))
  f.set({ ...receipt, status: 'unpaid' })
  const invalid = await f.run({ ...request, purpose: 'receipt' })
  assert.equal(invalid.status, 422)
  assert.doesNotMatch(invalid.body, /120\.50|Example Inc/)
  f.set({ ...product, purchased: '2030-01-01', warranty: '2018-01-01' })
  assert.equal((await f.run(request)).status, 422)
  assert.equal((await f.run(request)).status, 429)
  assert.equal(f.sends.length, 4)
})

test('자재와 결제 자료 스캔은 6개 언어에 촬영과 PDF 선택 수단을 제공한다', () => {
  for (const lang of langs) {
    const ui = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'KR', () => {}) },
        h(ScanAsset, { onAsset: () => {} }),
        h(ScanReceipt, { onReceipt: () => {} }),
      ),
    )
    assert.equal(ui.match(/capture="environment"/g)?.length, 2)
    assert.equal(ui.match(/application\/pdf/g)?.length, 2)
    assert.doesNotMatch(ui, /undefined|NaN/)
    if (lang !== 'ko') assert.doesNotMatch(ui, /[가-힣]/)
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { type Entry, example } from '../src/state'
import { langs, LocaleContext, makeLocale } from '../src/locale'
import { checkQuotes, itemsFor, quoteBasis, followUp, itemName, type Quote } from '../src/quoteCheck'
import { QuoteReview } from '../src/QuoteReview'

function leakage() {
  const e = example('leak')
  e.currency = 'USD'
  const bid = (name: string, cost: string): Quote => ({
    name,
    cost,
    extra: 'PRIVATE',
    review: {
      basis: quoteBasis(e, 'US'),
      items: {
        detection: { status: 'included' },
        source: { status: 'included' },
        dry: { status: 'included' },
        restore: { status: 'included' },
      },
    },
  })
  e.quotes = [bid('A', '310'), bid('B', '430')]
  return e as Entry & { quotes: Quote[] }
}
test('누수 원인 수리와 마감 복구를 분리하며 젖은 벽지에는 누수 항목을 적용', () => {
  const e = example('wallpaper')
  assert.deepEqual(itemsFor(e), ['prep', 'material', 'labor', 'clean'])
  assert.deepEqual(itemsFor({ ...e, answer: 1 }), ['detection', 'source', 'dry', 'restore'])
  assert.deepEqual(itemsFor(example('drain')), ['visit', 'clear', 'flow', 'clean'])
})
test('기본 금액이 저렴해도 건조비를 더한 총액을 비교하며 작업이 빠졌을 때는 차액 보류', () => {
  const e = leakage(),
    a = e.quotes[0].review!.items
  a.restore = { status: 'excluded' }
  a.dry = { status: 'extra', fee: '140' }
  const mixed = checkQuotes(e, 'US', 'USD')
  assert.equal(mixed.spread, null)
  assert.deepEqual(mixed.different, ['restore'])
  assert.match(followUp(mixed, 0, 'en'), /Restoring finishes/)
  assert.equal(followUp(mixed, 1, 'en'), '')
  a.restore = { status: 'included' }
  const final = checkQuotes(e, 'US', 'USD')
  assert.deepEqual(
    final.results.map((r) => r.total),
    [450, 430],
  )
  assert.equal(final.spread, 20)
  assert.equal(followUp(final, 0, 'en'), '')
})
test('금액 미확인, 범위 변경, 과거 저장 기록, 숫자 정밀도 오류는 비교에서 보류', () => {
  const e = leakage(),
    a = e.quotes[0]
  a.review!.items.dry = { status: 'extra' }
  for (const fee of ['', '-1', '1e3', '1,000', '1,2,3', '0.001', 'NaN']) {
    a.review!.items.dry.fee = fee
    assert.equal(checkQuotes(e, 'US', 'USD').spread, null)
  }
  a.review!.items.dry.fee = '0'
  assert.equal(checkQuotes(e, 'US', 'USD').spread, 120)
  assert.equal(checkQuotes(e, 'FR', 'USD').spread, null)
  assert.equal(checkQuotes({ ...e, answer: 0 }, 'US', 'USD').spread, null)
  assert.equal(checkQuotes({ ...e, kind: 'wallpaper', answer: 0 }, 'US', 'USD').spread, null)
  delete a.review
  assert.equal(checkQuotes(e, 'US', 'USD').spread, null)
  assert.equal(checkQuotes(e, 'US', '').spread, null)
})
test('소수점과 소수 쉼표를 처리하고 확인된 0원과 빈칸을 구별', () => {
  const e = leakage()
  e.quotes[0].cost = '0,1'
  e.quotes[0].review!.items.source = { status: 'extra', fee: '0.20' }
  e.quotes[1].cost = '0.40'
  const result = checkQuotes(e, 'US', 'USD')
  assert.equal(result.results[0].total, 0.3)
  assert.equal(result.spread, 0.1)
  assert.equal(checkQuotes(e, 'US', 'JPY').spread, null)
  e.quotes[1].cost = ''
  assert.equal(checkQuotes(e, 'US', 'USD').spread, null)
})
test('6개 언어 질문은 모르는 부분만 확인하고 다른 회사의 정보·메모·금액을 넣지 않음', () => {
  const e = leakage(),
    a = e.quotes[0].review!.items
  a.dry = { status: 'extra' }
  delete a.restore
  e.quotes[1].name = 'OTHER COMPANY'
  const review = checkQuotes(e, 'US', 'USD')
  for (const lang of langs) {
    const prompt = followUp(review, 0, lang)
    assert.ok(prompt.includes(itemName('dry', lang)))
    assert.ok(prompt.includes(itemName('restore', lang)))
    assert.ok(!prompt.includes(itemName('source', lang)))
    assert.doesNotMatch(prompt, /PRIVATE|OTHER COMPANY|310|430|undefined/)
    const html = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'US', () => {}) },
        h(QuoteReview, { e, change: () => {}, language: 'en' }),
      ),
    )
    assert.match(html, /How much are the following extra charges/)
    assert.doesNotMatch(html, /bidTotals|undefined|NaN/)
  }
})
test('기록 직렬화 후에도 확인한 항목과 추가비가 보존되고 같은 범위에서만 비교표를 렌더링', () => {
  const e = leakage()
  e.quotes[0].review!.items.dry = { status: 'extra', fee: '140' }
  const restored = JSON.parse(JSON.stringify(e)) as Entry
  const html = renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale('ko', 'US', () => {}) },
      h(QuoteReview, { e: restored, change: () => {}, language: 'en' }),
    ),
  )
  assert.match(html, /bidTotals/)
  assert.match(html, /450\.00/)
  assert.match(html, /20\.00/)
})

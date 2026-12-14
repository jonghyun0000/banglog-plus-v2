import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QuickCost } from '../src/QuickCost'
import { langs, LocaleContext, makeLocale, type Lang } from '../src/locale'
import { estimateRepairs, wallpapers } from '../src/pricing'
import { money } from '../src/market'
import { example, type Entry } from '../src/state'

const noop = () => {}
function summary(e: Entry, country = 'KR', lang: Lang = 'ko') {
  return renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale(lang, country, noop) },
      h(QuickCost, { e, openCosts: noop, openRequest: noop, change: noop }),
    ),
  )
}

test('마른 벽지는 범위 선택 및 실측 상태를 반영하며 상세 계산의 값과 일치한다', () => {
  const base = example('wallpaper')
  assert.match(summary(base), /예시 또는 미확인 치수 기준/)
  const paper = wallpapers[10]
  const changed = { ...base, scope: 'room' as const, measured: true, selected: paper.id }
  const html = summary(changed)
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 1)
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 2)
  assert.match(html, /직접 실측한 치수 기준/)
  assert.match(html, /3\.6 × 3 × 2\.3 m/)
  assert.ok(html.includes(paper.code))
  for (const item of estimateRepairs({ ...changed.size, wallpaper: paper })) {
    assert.ok(html.includes(money('ko', item.low) + ' – ' + money('ko', item.high)))
  }
  assert.match(summary({ ...base, size: { ...base.size, damageCm: 75 } }), /현장 견적 필요/)
})

test('젖은 벽지는 원인 점검 사례만, 불확실한 벽지는 현장 견적만 보여 준다', () => {
  const base = example('wallpaper')
  const wet = summary({ ...base, answer: 1 })
  assert.match(wet, /한 세대 누수 탐지/)
  assert.match(wet, /배관 수리, 마감 복구는 별도/)
  assert.match(wet, /href="https:\/\/soomgo.com/)
  assert.doesNotMatch(wet, /quickRows|도배|합지|80만 원/)
  const inspect = summary({ ...base, answer: 2 })
  assert.match(inspect, /현지 견적/)
  assert.doesNotMatch(inspect, /quickRows|[0-9]원/)
})

test('미선택 지역에는 위치 동의와 수동 선택, 미국은 달러 견적을 제공한다', () => {
  const paper = example('wallpaper')
  const noCountry = summary(paper, '')
  assert.match(noCountry, /대한민국/)
  assert.match(noCountry, /다른 국가 선택/)
  for (const lang of langs) {
    const countries = ['US', 'ES', '', 'KR']
    for (const country of countries) {
      for (const e of [paper, example('drain'), example('leak')]) {
        const html = summary(e, country, lang)
        if (!country) {
          assert.equal(html.match(/<button /g)?.length, 4)
          if (lang === 'en') assert.match(html, /United States.*South Korea/)
          if (lang === 'ko') assert.match(html, /대한민국.*미국/)
        }
        if (country === 'US') assert.match(html, /USD/)
        if (lang !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
        if (country !== 'KR') assert.doesNotMatch(html, /KRW|₩|quickRows|[0-9]원|soomgo.com/)
        assert.doesNotMatch(html, /NaN|undefined/)
      }
    }
  }
})

test('미응답, 재촬영, 위험 상황은 가격 안내와 견적 동작을 만들지 않는다', () => {
  const e = example('drain')
  const entries: Entry[] = [
    { ...e, answer: -1 },
    { ...e, answer: 2 },
    { ...e, diagnosis: { ...e.diagnosis!, condition: 'retake' } },
    { ...e, note: '오수가 역류하고 있어요' },
    { ...e, diagnosis: { ...e.diagnosis!, urgent: true } },
  ]
  for (const item of entries) assert.equal(summary(item), '')
})

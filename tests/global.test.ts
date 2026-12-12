import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  LocaleContext,
  selectLanguage,
  makeLocale,
  langs,
  entryCurrency,
  amount,
  type Lang,
} from '../src/locale'
import { regions, emergencyNumber, currencyFor } from '../src/countries'
import { entry, example, type Entry } from '../src/state'
import { pictures } from '../src/Home'
import { Report } from '../src/Report'
import { draft } from '../src/draft'
import { wallpapers } from '../src/pricing'
import { analyzeTextSignals, urgentText } from '../src/triageSignals'
import { instantWarning } from '../src/triageSafety'
import { emergencyIds } from '../src/diagnosis'
const noop = () => {}
function render(lang: Lang, country: string, e: Entry) {
  return renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale(lang, country, noop) },
      h(Report, {
        e,
        history: [],
        change: noop,
        save: noop,
        region: '',
        setRegion: noop,
        retry: noop,
        manual: noop,
        onNew: noop,
      }),
    ),
  )
}

test('앱 언어는 명시적 선택, 저장값, 기본 한국어 순으로 정하고 거주국은 추론하지 않음', () => {
  assert.equal(selectLanguage('vi-VN', 'en-CA'), 'vi')
  assert.equal(selectLanguage('zz', 'ja', 'en-US'), 'ja')
  assert.equal(selectLanguage('zh-Hant-HK'), 'zh')
  assert.equal(selectLanguage('es_MX'), 'es')
  assert.equal(selectLanguage('fr-FR', 'de-DE'), 'ko')
  assert.equal(selectLanguage('constructor', 'KO-kr'), 'ko')
  assert.equal(regions.size, 249)
  for (const lang of langs) {
    assert.equal(makeLocale(lang, '', noop).country, '')
    assert.equal(makeLocale(lang, 'JP', noop).country, 'JP')
  }
})
test('긴급 전화와 통화는 거주국 기준. 확인하지 않은 국가에는 연락처가 없음', () => {
  for (const [c, fire, police, cur] of [
    ['KR', '119', '112', 'KRW'],
    ['US', '911', '911', 'USD'],
    ['ES', '112', '112', 'EUR'],
    ['JP', '119', '110', 'JPY'],
    ['VN', '114', '113', 'VND'],
    ['CN', '119', '110', 'CNY'],
    ['AU', '000', '000', 'AUD'],
    ['BR', '', '', 'BRL'],
    ['', '', '', ''],
  ]) {
    assert.equal(emergencyNumber(c), fire)
    assert.equal(emergencyNumber(c, true), police)
    assert.equal(currencyFor(c), cur)
    for (const lang of langs) {
      const html = render(lang, c, example('electric'))
      const numbers = [...html.matchAll(/href="tel:(\d+)"/g)].map((m) => m[1])
      assert.deepEqual(numbers, [...new Set([fire, police].filter(Boolean))])
      assert.doesNotMatch(
        html,
        /id="places"|class="panel compare"|class="panel quotes"|class="photoEdit"/,
      )
    }
  }
})
test('저장한 견적이나 실제 지출은 거주 국가를 바꿔도 원래 통화로 유지', () => {
  const legacy = { ...entry('leak', 'photo'), actualCost: 50000 }
  assert.equal(entryCurrency(legacy, 'US'), 'KRW')
  assert.equal(entryCurrency({ ...legacy, currency: 'JPY' }, 'KR'), 'JPY')
  assert.equal(entryCurrency(entry('leak', 'photo'), 'DE'), 'EUR')
  assert.equal(
    entryCurrency({ ...entry('drain', 'manual'), quotes: [{ name: 'A', cost: '0', extra: '' }] }, 'AU'),
    'KRW',
  )
  for (const lang of langs) assert.match(amount(135.5, 'USD', lang), /USD/)
})
test('6개 언어의 8개 수리 사례를 렌더링하고 해외·미설정 금액과 오역 요소를 탐지', () => {
  for (const lang of langs)
    for (const kind of pictures) {
      for (const country of ['', 'US', 'KR']) {
        const html = render(lang, country, example(kind))
        assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/)
        if (country !== 'KR') assert.doesNotMatch(html, /₩|KRW|macodi\.co|map\.kakao|map\.naver/)
        if (lang !== 'ko' && country !== 'KR')
          assert.doesNotMatch(html.replaceAll('한국어', '').replace(/value="[^"]*"/g, ''), /[가-힣]/)
      }
    }
})
test('현지 요청서에는 직접 입력한 개인 메모·미확인 치수·해외의 한국 품번이 들어가지 않음', () => {
  const e = {
    ...example('wallpaper'),
    note: 'PRIVATE',
    room: 'PRIVATE',
    memo: 'PRIVATE',
    selected: wallpapers[0].id,
  }
  for (const lang of langs) {
    const text = draft(e, lang, 'US', false, false)
    assert.ok(!text.includes(wallpapers[0].code))
    assert.doesNotMatch(text, /PRIVATE|3[.,]6|8 cm/)
    const measured = draft({ ...e, measured: true }, lang, 'KR', false, false)
    assert.match(measured, /3[.,]6/)
    assert.match(measured, /8 cm/)
    assert.ok(measured.includes(wallpapers[0].code))
    const wet = draft({ ...e, measured: true, answer: 1 }, lang, 'KR', false, false)
    assert.ok(!wet.includes(wallpapers[0].code))
    assert.doesNotMatch(wet, /8 cm|3[.,]6|PRIVATE/)
    if (lang !== 'ko') assert.doesNotMatch(text + wet, /[가-힣]/)
  }
})
test('위험 안내와 다국어 오경보 회귀 검사', () => {
  for (const id of emergencyIds)
    if (id !== 'none')
      for (const lang of langs) {
        const [title, action] = instantWarning(id, lang)
        assert.ok(title && action)
        assert.doesNotMatch(title + action, /119|112|911|undefined/)
      }
  assert.equal(urgentText('Nước đang chảy chậm trong bồn rửa.'), false)
  assert.equal(urgentText('Máy giặt đang chạy.'), false)
  assert.equal(analyzeTextSignals('Nhà bếp đang cháy!').urgent, 'gas_smoke')
  assert.equal(urgentText('보일러에서 가스가 새요'), true)
  assert.equal(urgentText('가스가 새지 않아요'), false)
  assert.equal(urgentText('화재보험용 벽지 사진이에요'), false)
  assert.equal(urgentText('ガスが漏れています'), true)
})

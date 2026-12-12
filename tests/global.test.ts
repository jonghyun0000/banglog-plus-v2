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
      assert.doesNotMatch(html, /id="places"|class="panel compare"|class="panel quotes"|class="photoEdit"/)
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

test('질문 전에는 답 하나만 고르고 선택 후에는 할 일부터 안내한다', () => {
  const sample = example('wallpaper')
  for (const lang of langs) {
    const initial = render(lang, 'KR', { ...sample, source: 'photo', answer: -1 })
    assert.match(initial, /id="check-condition"/)
    assert.equal((initial.match(/class="choice"/g) ?? []).length, 3)
    assert.doesNotMatch(initial, /class="takeAction|class="panel steps|id="repair-draft"/)
    const result = render(lang, 'KR', sample)
    const order = ['class="panel steps', 'class="takeAction', 'class="moreHelp', 'class="runInfo'].map((id) =>
      result.indexOf(id),
    )
    assert.ok(order[0] > 0 && order.every((n, i) => i === 0 || n > order[i - 1]))
    assert.match(result, /class="resultGroup costStage" hidden=""/)
    assert.match(result, /class="resultGroup requestStage" hidden=""/)
    assert.ok(result.indexOf('id="repair-draft"') < result.indexOf('id="quote-check"'))
  }
})

test('젖은 벽지는 요청 문자가 먼저, 마른 벽지는 비용 비교가 먼저 나온다', () => {
  const e = example('wallpaper')
  const dry = render('ko', 'KR', e)
  const wet = render('ko', 'KR', { ...e, answer: 1 })
  for (const html of [dry, wet]) {
    assert.ok(html.includes('수리비와 주변 업체 보기') && html.includes('수리 요청 문자 보기'))
  }
  assert.ok(dry.indexOf('수리비와 주변 업체 보기') < dry.indexOf('수리 요청 문자 보기'))
  assert.ok(wet.indexOf('수리비와 주변 업체 보기') > wet.indexOf('수리 요청 문자 보기'))
  assert.match(wet, /누수 원인 점검/)
})

test('재촬영과 위험 신호를 구분하고, 위험 화면에서 일반 점검 제목이나 견적 도구를 제공하지 않는다', () => {
  const e = example('leak')
  const retry: Entry = {
    ...e,
    source: 'photo',
    diagnosis: { ...e.diagnosis!, condition: 'retake' },
    answer: -1,
  }
  const blurry = render('ko', 'KR', retry)
  assert.match(blurry, /retryPanel/)
  assert.doesNotMatch(blurry, /id="repair-draft"|class="takeAction|id="check-condition"/)
  const danger = render('ko', 'KR', { ...e, answer: 2 })
  assert.match(danger, /<h1[^>]*>전등 근처가 젖거나 천장이 처져요<\/h1>/)
  assert.match(danger, /class="answerPicker/)
  const signal = render('ko', 'KR', { ...retry, note: '가스가 새요' })
  assert.doesNotMatch(signal, /class="answerPicker|retryPanel/)
  for (const html of [danger, signal]) {
    assert.match(html, /role="alert"/)
    assert.doesNotMatch(html, /id="places"|id="repair-draft"|class="takeAction|class="photoThumb"/)
  }
})

test('관리실에만 문의할 증상은 업체 찾기를 거치지 않고 요청 문자로 이어진다', () => {
  const e: Entry = {
    ...entry('unknown', 'advice'),
    advice: {
      kind: 'unknown',
      title: '생활 소음',
      trade: '관리사무소',
      observation: '밤에 소음이 들려요',
      question: '어디에서 들리나요?',
      steps: ['시간 확인', '기록', '관리실 문의'],
      urgent: false,
    },
  }
  const html = render('ko', 'KR', e)
  assert.match(html, /id="repair-draft"/)
  assert.doesNotMatch(html, /class="resultGroup costStage"|id="places"|id="quote-check"|id="check-condition"/)
})

test('관리실과 업체에 보낼 요청 문자는 6개 언어로 분리되고 민감한 입력은 제외된다', () => {
  const wet = { ...example('leak'), note: 'PRIVATE', room: 'PRIVATE', memo: 'PRIVATE' }
  for (const lang of langs) {
    const manager = draft(wet, lang, 'KR', false, false, true)
    const provider = draft(wet, lang, 'KR', false, false)
    assert.notEqual(manager, provider)
    assert.doesNotMatch(manager + provider, /PRIVATE|undefined/)
    if (lang !== 'ko') assert.doesNotMatch(manager, /[가-힣]/)
    assert.ok(render(lang, 'KR', wet).includes(manager))
  }
  assert.doesNotMatch(draft(wet, 'ko', 'KR', false, false, true), /출장비|자재비|철거비/)
  assert.match(draft(wet, 'ko', 'KR', false, false), /출장비/)
  const stored: Entry = { ...wet, diagnosis: { ...wet.diagnosis!, emergency: 'electrical', urgent: false } }
  assert.match(render('ko', 'KR', stored), /role="alert"/)
  assert.doesNotMatch(render('ko', 'KR', stored), /class="takeAction|id="repair-draft"/)
})

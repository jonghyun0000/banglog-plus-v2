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
import { correctedEntry } from '../src/ChangeIssue'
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

test('앱 언어는 명시적 선택, 저장값, 기본 영어 순으로 정하고 거주국은 추론하지 않음', () => {
  assert.equal(selectLanguage('vi-VN', 'en-CA'), 'vi')
  assert.equal(selectLanguage('zz', 'ja', 'en-US'), 'ja')
  assert.equal(selectLanguage('zh-Hant-HK'), 'zh')
  assert.equal(selectLanguage('es_MX'), 'es')
  assert.equal(selectLanguage(), 'en')
  assert.equal(selectLanguage(null, ''), 'en')
  assert.equal(selectLanguage(null, 'ko'), 'ko')
  assert.equal(selectLanguage('en', 'ko'), 'en')
  assert.equal(selectLanguage('fr-FR', 'de-DE'), 'en')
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

test('다른 문제를 직접 고르면 사진·설명·위치만 남기고 새 판단을 시작한다', () => {
  const previous: Entry = {
    ...example('wallpaper'),
    source: 'photo',
    image: 'data:image/jpeg;base64,dGVzdA==',
    note: '벽에 얼룩이 생겼어요',
    room: '거실',
    scope: 'room',
    measured: true,
    follow: 1,
    quotes: [{ name: '업체', cost: '90000', extra: '' }],
    advice: {
      kind: 'wallpaper',
      title: '벽지 손상',
      trade: '도배',
      observation: '표면이 찢어졌어요',
      question: '젖어 있나요?',
      steps: ['표면 확인', '사진 촬영', '업체 문의'],
      urgent: false,
    },
  }
  const next = correctedEntry(previous, 'leak')
  assert.notEqual(next.id, previous.id)
  assert.equal(next.kind, 'leak')
  assert.equal(next.source, 'manual')
  assert.equal(next.answer, -1)
  assert.equal(next.scope, 'patch')
  for (const key of ['note', 'room', 'image'] as const) assert.equal(next[key], previous[key])
  for (const key of ['diagnosis', 'advice', 'follow', 'quotes', 'run', 'measured'] as const)
    assert.equal(next[key], undefined)
  assert.match(render('ko', 'KR', next), /id="check-condition"/)
})

test('상태를 고른 뒤에만 행동 순서와 비용, 요청 문자, 견적 비교가 표시된다', () => {
  const sample = example('wallpaper')
  for (const lang of langs) {
    const initial = render(lang, 'KR', { ...sample, source: 'photo', answer: -1 })
    assert.match(initial, /id="check-condition"/)
    assert.equal((initial.match(/class="choice"/g) ?? []).length, 3)
    assert.doesNotMatch(initial, /class="planSteps|class="taskChoices|id="repair-draft"|id="quote-check"/)
    const result = render(lang, 'KR', sample)
    const order = [
      'class="planSteps',
      'class="taskChoices',
      'class="quickRows',
      'id="repair-draft"',
      'id="quote-check"',
      'class="runInfo',
    ].map((id) => result.indexOf(id))
    assert.ok(order[0] > 0 && order.every((n, i) => i === 0 || n > order[i - 1]))
  }
})

test('마른 벽지는 비용을, 젖은 벽지는 관리실 문자를 먼저 보여 준다', () => {
  const e = example('wallpaper')
  for (const lang of langs) {
    for (const wet of [false, true]) {
      const issue = { ...e, answer: wet ? 1 : 0 }
      const html = render(lang, 'KR', issue)
      const selected = wet ? 'request' : 'costs'
      for (const task of ['request', 'costs', 'nearby']) {
        const active = task === selected
        assert.ok(html.includes(`aria-controls="task-${task}" aria-pressed="${active}"`))
        assert.ok(html.includes(`id="task-${task}" class="taskBody"${active ? '' : ' hidden=""'}>`))
      }
      const message = draft(issue, lang, 'KR', false, false, wet)
      assert.ok(html.includes(message))
      assert.match(html, /class="btn copyMessage"/)
      if (wet) assert.doesNotMatch(html, /class="quickRows"/)
    }
  }
  assert.match(render('ko', 'KR', { ...e, answer: 1 }), /누수 원인 점검/)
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
  assert.doesNotMatch(blurry, /id="repair-draft"|class="taskChoices|id="check-condition"/)
  const danger = render('ko', 'KR', { ...e, answer: 2 })
  assert.match(danger, /<h1[^>]*>전등 근처가 젖거나 천장이 처져요<\/h1>/)
  assert.match(danger, /class="answerPicker/)
  const signal = render('ko', 'KR', { ...retry, note: '가스가 새요' })
  assert.doesNotMatch(signal, /class="answerPicker|retryPanel/)
  for (const html of [danger, signal]) {
    assert.match(html, /role="alert"/)
    assert.doesNotMatch(html, /id="places"|id="repair-draft"|class="taskChoices|class="photoThumb"/)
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
  assert.doesNotMatch(
    html,
    /id="task-costs"|id="task-nearby"|id="places"|id="quote-check"|id="check-condition"/,
  )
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
  assert.doesNotMatch(render('ko', 'KR', stored), /class="taskChoices|id="repair-draft"/)
})

test('직접 보수 방법은 국가에 관계없이 작고 마른 벽지 손상에만 표시된다', () => {
  const e = example('wallpaper')
  for (const lang of langs) {
    for (const country of ['KR', 'US', '']) {
      assert.match(render(lang, country, e), /patchOpen/)
      assert.doesNotMatch(render(lang, country, { ...e, answer: 1 }), /patchOpen/)
      assert.doesNotMatch(render(lang, country, { ...e, scope: 'room' }), /patchOpen/)
      assert.doesNotMatch(render(lang, country, { ...e, size: { ...e.size, damageCm: 51 } }), /patchOpen/)
    }
  }
})

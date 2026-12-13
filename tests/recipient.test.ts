import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { draft, isTailored } from '../src/draft'
import { followQuestion } from '../src/follow'
import { langs, LocaleContext, makeLocale } from '../src/locale'
import { Quotes } from '../src/Records'
import type { Recipient } from '../src/residentPlan'
import { entry, example, type Entry } from '../src/state'

function render(e: Entry, target?: Recipient, contactOnly = false) {
  return renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale('ko', 'KR', () => {}) },
      h(Quotes, { e, target, contactOnly, tailored: isTailored(e), managerFirst: contactOnly }),
    ),
  )
}

test('세 수신자의 요청은 6개 언어로 분리하고 사용자 원문·연락처·사진을 싣지 않는다', () => {
  const e: Entry = {
    ...example('leak'),
    room: 'PRIVATE 301',
    image: 'PRIVATE',
    memo: 'PRIVATE',
    note: 'PRIVATE 010-1234-5678',
    repairCause: 'neighbor',
    follow: 0,
  }
  for (const lang of langs) {
    const messages = (['landlord', 'office', 'provider'] as const).map((to) =>
      draft(e, lang, 'KR', false, false, to),
    )
    assert.equal(new Set(messages).size, 3)
    assert.equal(messages[1], draft(e, lang, 'KR', false, false, true))
    assert.equal(messages[2], draft(e, lang, 'KR', false, false))
    const follow = followQuestion(e, lang)?.selected
    for (const text of messages) {
      assert.ok(follow && text.includes(follow))
      assert.doesNotMatch(text, /PRIVATE|010-1234|undefined|NaN/)
      if (lang !== 'ko') assert.doesNotMatch(text, /[가-힣]/)
      assert.ok(text.length < 1000)
    }
  }
  const office = draft(e, 'ko', 'KR', false, false, 'office')
  assert.match(office, /공용 배관/)
  assert.match(office, /다른 세대/)
  assert.match(office, /누가 부담/)
  assert.doesNotMatch(office, /윗집 책임|제가 부담|출장비/)
  assert.match(draft(e, 'ko', 'KR', false, false, 'landlord'), /원인 수리와 마감 복구/)
})

test('선택한 수신자와 인쇄용 본문이 일치하며 세입자와 자가 소유자에게 맞는 선택지를 제시한다', () => {
  const e: Entry = { ...example('wallpaper'), residentRole: 'tenant' }
  assert.match(render(e), /aria-pressed="true">집주인/)
  for (const id of ['landlord', 'office', 'provider'] as const) {
    const html = render(e, id)
    const text = draft(e, 'ko', 'KR', false, false, id)
    assert.equal(html.split(text).length - 1, 2)
    assert.ok(html.includes('class="btn copyMessage"'))
  }
  const owner = render({ ...e, residentRole: 'owner' })
  assert.doesNotMatch(owner, />집주인<\/button>/)
  assert.match(owner, /aria-pressed="true">수리 업체/)
})

test('공용·노후·사고·하자 단서는 원인 확인을 요청할 때만 반영하고 과실을 인정하지 않는다', () => {
  const e = example('wallpaper')
  const message = (repairCause?: Entry['repairCause']) =>
    draft({ ...e, repairCause }, 'ko', 'KR', false, false, 'landlord')
  assert.equal(message(), message('unknown'))
  assert.match(message('wear'), /자연스럽게 낡은/)
  assert.match(message('shared'), /공용 시설/)
  assert.match(message('accident'), /기존 손상/)
  assert.doesNotMatch(message('accident'), /제 잘못|제가 부담|제 과실/)
  assert.match(message('defect'), /하자보수/)
  assert.match(message(), /손상된 부분만/)
  assert.match(draft(example('drain'), 'ko', 'KR', false, false, 'office'), /세대 내부와 공용 배관/)
  assert.match(draft(example('moisture'), 'ko', 'KR', false, false, 'office'), /환기·단열/)
})

test('보증금 공제는 집주인에게 항목별 근거를, 관리실에는 점검 기록을 요청한다', () => {
  const e = entry('unknown', 'advice', 'PRIVATE 보증금 공제')
  assert.match(render(e, undefined, true), /aria-pressed="true">집주인/)
  for (const lang of langs) {
    const message = (to: Recipient) => draft(e, lang, 'KR', true, true, to)
    const owner = message('landlord')
    const office = message('office')
    assert.notEqual(owner, office)
    assert.doesNotMatch(owner + office, /PRIVATE|출장비/)
    if (lang !== 'ko') assert.doesNotMatch(owner + office, /[가-힣]/)
    else {
      assert.match(owner, /항목별 금액과 산정 근거/)
      assert.match(owner, /견적서나 영수증/)
      assert.match(office, /점검 기록과 사진/)
      assert.doesNotMatch(office, /반환 일정/)
    }
  }
})

test('소음은 업체 견적 대신 관리실 중재와 집주인 협조를 요청한다', () => {
  const e: Entry = {
    ...entry('unknown', 'advice'),
    advice: {
      kind: 'unknown',
      topic: 'noise',
      title: '생활 소음',
      trade: '관리사무소',
      urgent: false,
      question: '어떤 소리인가요?',
      observation: 'PRIVATE',
      steps: ['', '', ''],
    },
  }
  const office = render(e, undefined, true)
  assert.match(office, /aria-pressed="true">관리실/)
  assert.match(office, /중재/)
  assert.doesNotMatch(office, /PRIVATE|출장비|>수리 업체<\/button>/)
  assert.match(render(e, 'landlord', true), /관리실과 점검/)
})

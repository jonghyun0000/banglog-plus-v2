import { correctedEntry } from '../src/ChangeIssue'
import { roomName } from '../src/roomNames'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { entry, example } from '../src/state'
import { emptyHouse, profileHouse } from '../src/House'
import {
  fieldAction,
  fieldMetrics,
  followDay,
  isDue,
  matchedProof,
  mergeTicket,
  withCompletion,
} from '../src/fieldReview'
import { type Ticket, ticketTotal } from '../src/workModel'
import { timeline, guessArea, followCalendar } from '../src/journey'
import { FieldMetrics } from '../src/FieldReport'
import { Timeline } from '../src/Timeline'
import { LocaleContext, makeLocale, langs } from '../src/locale'
import { connectionStorageKey } from '../src/connection'
import { getSetting, setSetting } from '../src/locale'
const time = Date.parse('2026-11-03T10:00:00Z')
const ticket: Ticket = {
  id: 'room-id',
  created: time - 5000,
  updated: time,
  completedAt: time,
  rev: 3,
  epoch: 0,
  kind: 'leak',
  predicted: 'leak',
  model: 'test-1',
  predictionId: 'proof-a',
  scope: 'visit',
  country: 'KR',
  currency: 'KRW',
  city: 'Seoul',
  brief: 'first visit',
  status: 'closed',
  confirmed: true,
  reviewed: true,
  stats: true,
  trial: false,
  bids: [],
  messages: [],
  history: [
    {
      stage: 0,
      step: 'inspect',
      at: time - 4000,
      visit: { trade: 'wallpaper', cause: 'pending', fix: 'superseded', total: 123 },
      confirmed: false,
    },
    {
      stage: 0,
      step: 'inspect',
      at: time - 3000,
      visit: { trade: 'leak', cause: 'fixture', fix: 'repair', total: 40 },
      confirmed: true,
    },
  ],
  visit: { trade: 'wallpaper', cause: 'tear', fix: 'finish', total: 30 },
  submittedAt: time - 1000,
}
test('주택별 수리 링크, 지역 및 기기 정보는 다른 집과 분리하고 언어 설정은 유지한다', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const m = new Map<string, string>()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) },
    })
    setSetting('rooms', 'original')
    setSetting('lang', 'es')
    const connect = (id: string) =>
      m.set(connectionStorageKey, JSON.stringify({ profile: { id }, key: 'x'.repeat(43) }))
    const first = crypto.randomUUID()
    connect(first)
    assert.equal(getSetting('rooms'), '')
    setSetting('rooms', 'office')
    connect(crypto.randomUUID())
    assert.equal(getSetting('rooms'), '')
    assert.equal(getSetting('lang'), 'es')
    connect(first)
    assert.equal(getSetting('rooms'), 'office')
    m.delete(connectionStorageKey)
    assert.equal(getSetting('rooms'), 'original')
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
test('QR 등록은 자재 중복 없이 재연결하고 직접 적은 별명을 보존한다', () => {
  const info = {
    building: 'QA',
    unit: '101',
    country: 'KR',
    city: 'Seoul',
    id: crypto.randomUUID(),
    asset: 'Silk',
    code: '123',
    room: '거실',
  }
  const h = profileHouse(emptyHouse, info)
  assert.equal(h.info.nickname, 'QA 101')
  h.info.nickname = 'Home'
  const restored = profileHouse(h, info)
  assert.equal(restored.assets.length, 1)
  assert.equal(restored.info.nickname, 'Home')
  assert.equal(restored.assets[0].code, '123')
  assert.equal(guessArea('거실 벽지가 뜯어졌어요', 'ko'), '거실')
  assert.equal(guessArea('거실과 주방', 'ko'), undefined)
  assert.equal(guessArea('baño', 'es'), 'Baño')
})
test('공간별 이력에서 예시 제외, 현재와 재점검 방문 구분, 반려 비용 중복 합산 제외', () => {
  const base = { ...entry('leak', 'manual'), room: '거실', created: time - 5000 }
  const open = mergeTicket(base, { ...ticket, status: 'finished', confirmed: undefined })
  assert.equal(open.visits?.[0].approved, false)
  assert.equal(open.visits?.at(-1)?.approved, undefined)
  const e = mergeTicket(base, ticket)
  assert.equal(ticketTotal(ticket), 70)
  assert.equal(e.actualCost, 70)
  const list = timeline([e, { ...e, room: '침실' }, example('leak')], [], '거실')
  assert.deepEqual(
    list.map((x) => x.type),
    ['complete', 'visit', 'visit', 'visit', 'open'],
  )
  assert.equal(timeline([example('wallpaper')], []).length, 0)
  assert.equal(withCompletion({ ...e, done: true }, time + 5555).completedAt, time)
  assert.equal(withCompletion({ ...e, done: false }).completedAt, undefined)
})
test('영수증 금액·통화·사진 전후 확인과 실결제 대조, 원본이나 업체의 임의 인증 거부', () => {
  const w = structuredClone(ticket)
  const p = { paid: 70, receipt: 70, pair: true, currency: 'KRW' }
  for (const bad of [
    { ...p, currency: 'USD' },
    { ...p, paid: -1 },
    { ...p, receipt: NaN },
    { ...p, image: 'private' },
  ])
    assert.equal(fieldAction(w, 'owner', 'evidence', bad), false)
  for (const r of ['tech', 'manager', 'admin'] as const) assert.equal(fieldAction(w, r, 'evidence', p), false)
  assert.equal(fieldAction(w, 'owner', 'evidence', p), true)
  assert.equal(w.reviewed, false)
  assert.equal(matchedProof(70, 'KRW', w.evidence), true)
  assert.equal(matchedProof(80, 'KRW', w.evidence), false)
  assert.equal(fieldMetrics([w]).verified, 0)
  w.reviewed = true
  assert.equal(fieldMetrics([w]).verified, 1)
  assert.equal(
    withCompletion({
      ...entry('leak', 'manual'),
      done: true,
      image: 'same',
      afterPhoto: 'same',
      paired: true,
    }).paired,
    false,
  )
})
test('완료일 기준 30일 경계, 중복·대리 응답 차단과 실제 응답만 사용', () => {
  const w = structuredClone(ticket)
  const due = followDay(time)
  assert.equal(due - time, 30 * 86400000)
  assert.equal(isDue(w, due - 1), false)
  assert.equal(fieldAction(w, 'owner', 'followUp', { recurred: true }, due - 1), false)
  assert.equal(fieldAction(w, 'manager', 'followUp', { recurred: true }, due), false)
  assert.equal(fieldAction(w, 'owner', 'followUp', { recurred: true }, due), true)
  assert.equal(fieldAction(w, 'owner', 'followUp', { recurred: false }, due + 1), false)
  assert.equal(isDue(w, due), false)
  const m = fieldMetrics([w, { ...ticket, id: 'other' }], due + 1)
  assert.deepEqual([m.eligible, m.answers, m.recurred], [2, 1, 1])
  const event = followCalendar(time, w.id, '30-day check')
  assert.match(event, /BEGIN:VALARM/)
  assert.match(event, /DTSTART:20261203T100000Z/)
  assert.doesNotMatch(event, /Seoul|first visit/)
})
test('관리자 평가는 동의하고 검토한 두 고유 판독을 첫 승인 공종과 대조한다', () => {
  const m = fieldMetrics([
    ticket,
    ticket,
    { ...ticket, id: 'b', predictionId: 'proof-b', predicted: 'drain' },
    { ...ticket, stats: false, predictionId: 'private' },
    { ...ticket, trial: true, predictionId: 'sample' },
    { ...ticket, reviewed: false, predictionId: 'skip' },
    { ...ticket, predictionId: undefined },
  ])
  assert.deepEqual([m.n, m.matched, m.mismatches.length], [2, 1, 1])
  assert.deepEqual(m.models, [{ model: 'test-1', n: 2, correct: 1 }])
})
test('여섯 언어의 타임라인과 평가표에 비공개 문구를 표시하지 않는다', () => {
  const noop = () => {}
  for (const lang of langs) {
    const e = mergeTicket({ ...entry('leak', 'manual', 'private-note'), created: time - 5000 }, ticket)
    const html = render(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'KR', noop) },
        h(Timeline, { history: [e], assets: [], onAsset: noop, onOpen: noop }),
        h(FieldMetrics, { tickets: [ticket] }),
      ),
    )
    assert.doesNotMatch(html, /undefined|NaN|private-note|first visit|proof-a/)
    if (lang !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
  }
})

test('다른 언어로 등록된 동일 공간을 묶고 사용자가 지정한 이름을 남긴다', () => {
  const e = { ...entry('leak', 'manual'), room: 'Living room' }
  assert.equal(timeline([e], [], '거실').length, 1)
  for (const lang of langs) assert.equal(roomName(roomName('  living ROOM ', lang), 'ko'), '거실')
  assert.equal(roomName('Living room 2', 'ko'), 'Living room 2')
  assert.equal(timeline([e], [], '거실 2').length, 0)
})
test('다른 문제로 정정해도 평가용 원래 공종만 남기며 예시·재생은 제외한다', () => {
  const before = { ...entry('wallpaper', 'photo'), run: { model: 'qa', ms: 100, prediction: 'signed' } }
  const after = correctedEntry(correctedEntry(before, 'leak'), 'drain')
  assert.equal(after.run, undefined)
  assert.equal(after.kind, 'drain')
  assert.deepEqual(after.initialPrediction, { kind: 'wallpaper', model: 'qa', proof: 'signed' })
  assert.equal(correctedEntry({ ...before, source: 'example' }, 'drain').initialPrediction, undefined)
  assert.equal(
    correctedEntry({ ...before, run: { ...before.run, sample: true } }, 'drain').initialPrediction,
    undefined,
  )
})

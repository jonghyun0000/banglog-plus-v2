import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { entry, example } from '../src/state'
import { langs, LocaleContext, makeLocale } from '../src/locale'
import {
  advanceDay,
  daysLeft,
  finishTask,
  calendarEvent,
  milestones,
  newAsset,
  reoccurs,
  relatedAssets,
  matchingRepairs,
  validPair,
  type Comparison,
} from '../src/House'
import { HouseView, HouseHint } from '../src/HouseView'
import { MoveSheet, MoveEditor } from '../src/HouseMove'

test('구독 없는 점검 일정은 완료일을 기준으로 갱신하고 월말·윤년을 처리한다', () => {
  assert.equal(advanceDay('2028-01-31', 1), '2028-02-29')
  assert.equal(advanceDay('2028-02-29', 12), '2029-02-28')
  assert.equal(daysLeft('2026-03-09', '2026-03-07'), 2)
  const a = { ...newAsset(), warranty: '2027-01-25', next: '2026-08-17', every: 6 }
  assert.deepEqual(
    milestones([a]).map((e) => e.type),
    ['check', 'warranty'],
  )
  const b = finishTask(a, '2026-08-31')
  assert.equal(b.last, '2026-08-31')
  assert.equal(b.next, '2027-02-28')
  assert.deepEqual(
    milestones([b]).map((e) => e.type),
    ['warranty', 'check'],
  )
  assert.equal(finishTask({ ...b, every: 0 }).next, '')
})

test('달력 알림 파일은 기한과 제목만 넣고 개인 메모와 줄바꿈 명령은 제외한다', () => {
  const a = {
    ...newAsset(),
    provider: 'SECRET-XYZ',
    room: 'PRIVATE',
    warranty: '2028-02-23',
    next: '2028-02-12',
  }
  const [c, w] = milestones([a])
  const event = calendarEvent(w, '거실 필터\\제품; ' + '사진'.repeat(17) + '\r\nATTENDEE:test')
  assert.match(event, /TRIGGER:-P7D/)
  assert.match(event, /DTSTART;VALUE=DATE:20280223/)
  assert.doesNotMatch(event, /SECRET-XYZ|PRIVATE|\r\nATTENDEE:/)
  assert.match(event, /필터\\\\제품\\;/)
  for (const line of event.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
  assert.match(calendarEvent(c, 'Check'), /TRIGGER:-P1D/)
})

test('저장한 실제 수리와 방 이름을 연결하고 예시·다른 공간·긴급 건에는 관련 기록을 띄우지 않는다', () => {
  const old = { ...entry('wallpaper', 'photo'), room: 'Study', done: true, actualCode: 'REF-09', created: 1 }
  const model = { ...example('wallpaper'), room: 'Study', created: 2 }
  const photo = { ...model, source: 'photo' as const }
  const other = { ...entry('wallpaper', 'manual'), room: 'Living room', created: 3 }
  const later = { ...entry('wallpaper', 'manual'), room: ' study ', created: 4 }
  assert.equal(reoccurs([model, photo, other], old), false)
  assert.equal(reoccurs([later], old), true)
  assert.deepEqual(relatedAssets([newAsset(old)], other), [])
  assert.equal(relatedAssets([newAsset(old)], later)[0].code, 'REF-09')
  assert.equal(matchingRepairs([old], later).length, 1)
  assert.equal(renderToStaticMarkup(h(HouseHint, { e: photo, history: [old] })), '')
  assert.equal(
    renderToStaticMarkup(h(HouseHint, { e: { ...later, note: '가스가 샙니다' }, history: [old] })),
    '',
  )
  assert.match(renderToStaticMarkup(h(HouseHint, { e: later, history: [old] })), /REF-09/)
})
const visit: Comparison = {
  id: 'pair',
  room: 'Hall',
  before: { day: '2024-02-29', notes: 'Paint intact', photo: 'data:image/jpeg;base64,AA==' },
  after: { day: '', notes: '' },
  finding: 'unknown',
  record: 'incident',
}
test('입주 상태만 먼저 저장 가능하며, 퇴거 기록은 실제 날짜와 설명 또는 사진이 있어야 한다', () => {
  const today = '2025-12-15'
  assert.ok(validPair(visit, today))
  for (const after of [
    { day: '2024-02-30', notes: 'check' },
    { day: '', notes: 'check' },
    { day: '2026-01-01', notes: 'future' },
    { day: '2023-11-12', notes: 'earlier' },
    { day: '2024-09-11', notes: ' ' },
  ])
    assert.ok(!validPair({ ...visit, after }, today))
  assert.ok(validPair({ ...visit, after: { day: '2024-12-31', notes: '', photo: 'photo' } }, today))
})

test('6개 언어의 입퇴거 양식은 명시적 사진 출력 선택만 반영하고 연결 기록의 개인정보를 내보내지 않는다', () => {
  const noop = () => {}
  const record = {
    ...entry('leak', 'manual'),
    id: 'incident',
    room: 'privateRoom',
    note: 'personalNote',
    memo: 'secretMemo',
    image: 'privateImage',
    actualCost: 786555,
  }
  for (const lang of langs) {
    const value = makeLocale(lang, '', noop)
    const render = (content: ReturnType<typeof h>) =>
      renderToStaticMarkup(h(LocaleContext.Provider, { value }, content))
    const home = render(h(HouseView, { history: [record], onOpen: noop, onClose: noop }))
    assert.match(home, /<h1>.+?<\/h1>/)
    const editor = render(
      h(MoveEditor, { initial: visit, history: [], onSave: noop, close: noop, error: '', busy: false }),
    )
    assert.match(editor, /aria-pressed="true".*?aria-pressed="false"/)
    const sheet = (photos: boolean) => render(h(MoveSheet, { move: visit, history: [record], photos }))
    const plain = sheet(false)
    assert.match(plain, /2024-02-29/)
    assert.doesNotMatch(plain, /<img|privateRoom|secretMemo|personalNote|786555|privateImage/)
    assert.match(sheet(true), /data:image\/jpeg/)
    assert.doesNotMatch(sheet(true), /privateRoom|secretMemo|personalNote|786555|privateImage/)
    if (lang !== 'ko') assert.doesNotMatch(plain + home + editor, /[가-힣]/)
  }
})

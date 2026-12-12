import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, guides, kinds, inferKind, risk, emergency, getTrade } from '../src/guide.ts'
test('모든 유형과 선택지에 3단계 행동이 있다', () => {
  assert.equal(kinds.length, 13)
  for (const k of kinds)
    for (const [i] of guides[k].options.entries()) {
      const steps = plan(k, i)
      assert.equal(steps.length, 3)
      assert.ok(steps.every((s) => s.trim().length > 5))
    }
})
test('젖은 벽지와 마른 벽지는 우선 점검과 업체가 다르다', () => {
  assert.equal(getTrade('wallpaper', 1), 'leak')
  assert.equal(getTrade('wallpaper', 0), 'wallpaper')
  assert.match(plan('wallpaper', 1)[0], /원인/)
  assert.doesNotMatch(plan('wallpaper', 2).join(','), /색 차이/)
  assert.equal(inferKind('윗집에서 물이 새서 벽지가 축축해요'), 'leak')
  assert.equal(inferKind('윗집에서 발소리가 들려요'), 'unknown')
})
test('여러 곳 배수 막힘, 오수 역류, 전기·낙하 위험을 구분한다', () => {
  assert.match(plan('drain', 1)[0], /공용 배관/)
  assert.match(plan('drain', 2)[0], /오수/)
  assert.ok(!emergency('drain', 0))
  assert.ok(!emergency('drain', 1))
  assert.ok(emergency('drain', 2))
  assert.ok(risk('배수구에서 오수가 역류해요'))
  for (const kind of ['electric', 'heating', 'tile', 'window', 'leak'] as const)
    assert.ok(emergency(kind, 2))
  for (const note of [
    '가스 냄새가 심해요',
    '천장이 처져요',
    '전등에 물이 새요',
    '콘센트에서 불꽃이 튀어요',
  ])
    assert.ok(risk(note))
})
test('증상 부인과 함께 보고된 다른 위험을 구분한다', () => {
  assert.equal(risk('가스 냄새는 없어요. 온수만 안 나와요.'), false)
  assert.equal(risk('가스 냄새는 없고 천장이 처져요'), true)
  assert.equal(risk('가스 냄새가 나요'), true)
})

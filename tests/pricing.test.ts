import test from 'node:test'
import assert from 'node:assert/strict'
import { estimateRepairs, matchWallpapers, wallpapers } from '../src/pricing.ts'

const input = { width: 3, height: 2.4, depth: 3, damageCm: 8 }
const paper = wallpapers.find((w) => w.code === '49611-01')!
const silk = wallpapers.find((w) => w.code === 'PR002-12')!

test('각 후보의 구매 단위, 가격, 품번, 개별 상품 페이지', () => {
  assert.equal(new Set(wallpapers.map((w) => w.id)).size, wallpapers.length)
  assert.equal(new Set(wallpapers.map((w) => w.url)).size, wallpapers.length)
  assert.ok(wallpapers.length >= 10)
  for (const w of wallpapers) {
    assert.ok(w.price > 0 && Number.isInteger(w.price))
    assert.equal(w.unit, '1롤')
    assert.match(w.url, /^https:\/\/macodi\.co\.kr\/product\/\d+\/$/)
    assert.match(w.hex, /^#[a-f\d]{6}$/)
    assert.match(w.note, /cm ×/)
  }
})

test('색상과 질감이 가까운 후보를 우선하고 원본 순서를 보존', () => {
  const original = wallpapers.map((w) => w.id)
  assert.equal(matchWallpapers('연회색', '직물')[0].code, '49598-03')
  assert.equal(matchWallpapers('아이보리', '매끈한 무지')[0].code, '49581-02')
  assert.equal(matchWallpapers('베이지색', '실크 미장')[0].code, 'PR002-02')
  assert.equal(matchWallpapers('백색', '합지 회벽')[0].code, '49611-01')
  assert.equal(matchWallpapers('크림 화이트', '실크 회벽')[0].code, 'PR002-12')
  assert.equal(matchWallpapers('', '', '#c6dce8')[0].code, '49577-18')
  assert.deepEqual(
    matchWallpapers('', '', '#12xyz0').map((w) => w.id),
    original,
  )
  assert.deepEqual(
    wallpapers.map((w) => w.id),
    original,
  )
})

test('부분 보수는 보유 자재와 새 롤 구입 비용을 구분하고 면적은 재단 여유를 포함', () => {
  const [patch] = estimateRepairs({ ...input, wallpaper: paper })
  assert.equal(patch.low, 4620)
  assert.equal(patch.high, 4620 + paper.price)
  assert.equal(patch.area, 0.0144)
  assert.equal(patch.quoteOnly, false)
  assert.equal(estimateRepairs({ ...input, damageCm: 51 })[0].quoteOnly, true)
})

test('벽 한 면과 네 벽의 각 폭수를 올림하고 같은 롤의 여분을 활용', () => {
  const [, wall, room] = estimateRepairs({ ...input, wallpaper: paper })
  assert.equal(wall.area, 7.2)
  assert.equal(room.area, 28.8)
  // 3m per wall needs 4 strips. Each 17.75m roll yields 7 strips at 2.5m.
  assert.equal(wall.low, 200000 + paper.price)
  assert.equal(room.low, 380000 + 3 * paper.price)
  assert.equal(room.high, room.low + paper.price)
  const [, silkWall, silkRoom] = estimateRepairs({ ...input, wallpaper: silk })
  assert.equal(silkWall.low, 250000 + silk.price)
  assert.equal(silkRoom.low, 400000 + silk.price * 2)
})

test('벽 폭수의 실수 오차로 다음 롤의 가격이 추가되지 않음', () => {
  const [, exact] = estimateRepairs({ ...input, width: 0.93 * 7, wallpaper: paper })
  const [, extra] = estimateRepairs({ ...input, width: 6.52, wallpaper: paper })
  assert.equal(exact.low, 200000 + paper.price)
  assert.equal(extra.low, exact.low + paper.price)
})

test('시공비 구간은 벽 넓이와 방 바닥 넓이를 다르게 적용함', () => {
  for (const [depth, expected] of [
    [2, 380000],
    [2.01, 430000],
    [3.3, 430000],
    [3.31, 860000],
    [6.6, 860000],
  ]) {
    const room = estimateRepairs({ ...input, width: 5, depth, wallpaper: paper })[2]
    assert.equal(room.quoteOnly, false)
    assert.match(room.detail, new RegExp(expected.toLocaleString('ko-KR')))
  }
  const [, wall, room] = estimateRepairs({ ...input, width: 5, height: 3.3, depth: 6.7 })
  assert.equal(wall.quoteOnly, false)
  assert.equal(room.quoteOnly, true)
  assert.equal(estimateRepairs({ ...input, width: 7 })[1].quoteOnly, true)
})

test('미입력과 비정상 치수에서는 관련 계산만 중단', () => {
  for (const value of [NaN, Infinity, 0, -3]) {
    const [patch, wall, room] = estimateRepairs({ ...input, depth: value })
    assert.equal(patch.quoteOnly, false)
    assert.equal(wall.quoteOnly, false)
    assert.equal(room.quoteOnly, true)
    assert.ok(
      estimateRepairs({ ...input, height: value })
        .slice(1)
        .every((e) => e.quoteOnly),
    )
  }
})

test('사용자가 임의로 바꾼 가격은 적용하지 않음', () => {
  const forged = { ...paper, price: 1 }
  assert.deepEqual(
    estimateRepairs({ ...input, wallpaper: forged }),
    estimateRepairs({ ...input, wallpaper: paper }),
  )
})

import { serviceCosts } from '../src/serviceCosts.ts'

test('생활 수리 11개 분야에 작업 범위, 가격 원문과 HTTPS 근거가 있고 미분류 견적은 없음', () => {
  assert.equal(serviceCosts.unknown, undefined)
  assert.equal(serviceCosts.wallpaper, undefined)
  assert.ok(serviceCosts.leak?.length && serviceCosts.drain?.length)
  assert.equal(Object.keys(serviceCosts).length, 11)
  for (const examples of Object.values(serviceCosts)) {
    assert.ok(examples.length)
    for (const item of examples) {
      assert.equal(new URL(item.url).protocol, 'https:')
      assert.match(item.price, /원/)
      assert.ok(item.label && item.note && item.source)
    }
  }
})

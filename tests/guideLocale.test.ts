import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement as el } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { guideFor, planFor } from '../src/guideLocale.ts'
import { checkWater, emergency, guides, kinds } from '../src/guide.ts'
import { Schematic } from '../src/Schematic.tsx'
import { Tracking } from '../src/Tracking.tsx'
import { CameraCapture } from '../src/CameraCapture.tsx'
import { langs, LocaleContext, makeLocale, type Lang } from '../src/locale.ts'
import { entry, example } from '../src/state.ts'
import { Report } from '../src/Report.tsx'

const avoidNumbers = /(?:^|\D)(?:119|112|911|114|113|110|000)(?:\D|$)/
function verifyCopy(value: string, lang: Lang) {
  assert.ok(value.trim().length > 0)
  assert.doesNotMatch(value, /undefined|NaN|null/)
  assert.doesNotMatch(value, avoidNumbers)
  if (lang !== 'ko') assert.doesNotMatch(value, /[가-힣]/)
}
const size = { width: 3.6, height: 2.3, depth: 3, damageCm: 8 }

test('6개 언어의 13종 가이드는 선택지, 위험 대응, 사진 정보를 유지한다', () => {
  assert.equal(langs.length, 6)
  assert.equal(kinds.length, 13)
  for (const lang of langs)
    for (const kind of kinds) {
      const g = guideFor(kind, lang)
      assert.equal(g.options.length, 3)
      assert.equal(new Set(g.options).size, 3)
      assert.deepEqual(g.box, guides[kind].box)
      assert.equal(g.photo, guides[kind].photo)
      for (const value of [g.name, g.desc, g.trade, g.question, ...g.options, ...g.first, ...g.after])
        verifyCopy(value, lang)
      for (const answer of [0, 1, 2]) {
        const plan = planFor(kind, answer, lang)
        assert.equal(plan.length, 3)
        assert.equal(plan[0], g.first[answer])
        for (const value of plan) verifyCopy(value, lang)
        if (checkWater(kind, answer)) assert.deepEqual(plan.slice(1), guideFor('leak', lang).after)
        else if (emergency(kind, answer) || (kind === 'wallpaper' && answer === 2))
          assert.notDeepEqual(plan.slice(1), g.after)
        else assert.deepEqual(plan.slice(1), g.after)
      }
    }
})

test('234개 언어·유형·상황 조합의 SVG 라벨과 대체 텍스트에 고정 전화번호가 없다', () => {
  for (const lang of langs)
    for (const kind of kinds)
      for (const answer of [0, 1, 2]) {
        const svg = renderToStaticMarkup(
          el(Schematic, { kind, lang, answer, ...size, color: '#e8e0cb', scope: 'patch' }),
        )
        assert.match(svg, /viewBox="0 0 500 260"/)
        const alt = svg.match(/aria-label="([^"]+)"/)?.[1] ?? ''
        verifyCopy(alt, lang)
        assert.ok(alt.startsWith(guideFor(kind, lang).name))
        const labels = Array.from(svg.matchAll(/<tspan[^>]*>([^<]+)<\/tspan>/g), (m) => m[1])
        assert.ok(labels.length >= 3)
        labels.forEach((label) => verifyCopy(label, lang))
      }
})

test('언어 설정을 바꾸면 도식과 카메라, 수리 전후 비교도 같은 언어로 표시한다', () => {
  const e = {
    ...entry('wallpaper', 'manual'),
    image: 'data:image/jpeg;base64,AA==',
    afterPhoto: 'data:image/jpeg;base64,AA==',
  }
  for (const lang of langs) {
    const value = makeLocale(lang, 'US', () => {})
    const markup = renderToStaticMarkup(
      el(
        LocaleContext.Provider,
        { value },
        el(CameraCapture, { close: () => {}, onFile: () => {}, pick: () => {} }),
        el(Tracking, { e, change: () => {} }),
        el(Schematic, { kind: e.kind, answer: 0, ...size, scope: 'room', color: '#f8f8ed' }),
      ),
    )
    assert.ok(markup.includes(value.photoLabel) && markup.includes(value.uploadLabel))
    assert.ok(markup.includes(guideFor(e.kind, lang).name))
    if (lang !== 'ko') assert.doesNotMatch(markup, /[가-힣]/)
  }
})

test('오수 역류를 선택한 여섯 언어 보고서에는 일반 견적과 상업적 추천이 노출되지 않는다', () => {
  const noop = () => {}
  for (const lang of langs) {
    const html = renderToStaticMarkup(
      el(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'KR', noop) },
        el(Report, {
          e: { ...example('drain'), answer: 2 },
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
    assert.match(html, /role="alert"/)
    assert.ok(html.includes(guideFor('drain', lang).first[2]))
    assert.doesNotMatch(html, /id="places"|id="quote-check"|class="costEx"|class="panel quotes"/)
  }
})

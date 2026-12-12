import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LocaleContext, makeLocale, selectLanguage } from '../src/locale'
import { example, type Entry } from '../src/state'
import { Report } from '../src/Report'
import { printable } from '../src/RepairSheet'
import { draft } from '../src/draft'
import { metricLength, displayLength, areaString } from '../src/units'

test('세 가지 사례에 시연용 Astra 분석과 실측 시간이 명시된다', () => {
  assert.equal(selectLanguage(), 'ko')
  for (const [kind, sign] of [
    ['wallpaper', 'wallpaper_tear'],
    ['leak', 'ceiling_water_mark'],
    ['drain', 'drain_pool'],
  ] as const) {
    const e = example(kind)
    assert.equal(e.source, 'example')
    assert.equal(e.run?.model, 'gpt-6.3-astra')
    assert.equal(e.run?.recorded, true)
    assert.ok((e.run?.ms ?? 0) > 0)
    assert.equal(e.diagnosis?.kind, kind)
    assert.equal(e.diagnosis?.sign, sign)
    assert.ok(e.image?.endsWith('/' + kind + '.webp'))
  }
  assert.equal(example('tile').run, undefined)
})
test('오수 역류, 전기·가스 위험이면 비용, 견적, 인쇄 도구를 전부 숨긴다', () => {
  const noop = () => {}
  const drain = example('drain')
  const cases: Entry[] = [
    { ...drain, diagnosis: { ...drain.diagnosis!, sign: 'drain_backflow', quality: 'clear' } },
    { ...drain, note: '오수가 역류하고 있어요' },
    { ...example('wallpaper'), note: '콘센트에 물이 들어갔어요' },
    { ...example('wallpaper'), note: '가스가 샙니다' },
  ]
  for (const e of cases) {
    const html = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale('ko', 'KR', noop) },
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
    assert.equal(printable(e), false, e.note)
    assert.ok(html.includes('urgentFirst'), e.note)
    assert.ok(!/resultNav|requestPrint|class="compare|class="recheck/.test(html), e.note)
  }
})
test('미국 치수의 왕복 변환과 단위 선택은 확정한 치수와 요청서에만 반영된다', () => {
  const e = example('wallpaper')
  e.size = {
    width: metricLength(12, 'm', true),
    height: metricLength(8, 'm', true),
    depth: metricLength(10, 'm', true),
    damageCm: metricLength(6, 'cm', true),
  }
  assert.equal(displayLength(e.size.damageCm, 'cm', true), 6)
  assert.match(areaString(e.size.width * e.size.height, 'en', true), /96 ft²/)
  assert.doesNotMatch(draft(e, 'en', 'US', false, false), /12 × 8 ft|6 in/)
  e.measured = true
  assert.match(draft(e, 'en', 'US', false, false), /12 × 8 ft/)
  assert.match(draft(e, 'en', 'US', false, false), /6 in/)
  assert.match(draft(e, 'es', 'US', false, false), /12 × 8 ft/)
  e.units = 'metric'
  assert.doesNotMatch(draft(e, 'en', 'US', false, false), /12 × 8 ft|6 in/)
  assert.match(draft(e, 'en', 'US', false, false), /15.24 cm/)
})

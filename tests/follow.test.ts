import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { entry, example } from '../src/state'
import { kinds, emergency } from '../src/guide'
import { langs, LocaleContext, makeLocale } from '../src/locale'
import { draft } from '../src/draft'
import { Followup } from '../src/Followup'
import { followQuestion } from '../src/follow'
const noop = () => {}
test('문답은 현재 선택한 공종과 상태에 따라 달라지며 위험 신호와 재촬영에서는 생략된다', () => {
  const wall = example('wallpaper')
  assert.equal(followQuestion(wall, 'ko')?.id, 'spare')
  assert.equal(followQuestion({ ...wall, answer: 1 }, 'ko')?.id, 'rain')
  assert.equal(followQuestion(example('leak'), 'ko')?.id, 'rain')
  assert.equal(followQuestion(example('drain'), 'ko')?.id, 'prior')
  assert.equal(followQuestion({ ...example('drain'), answer: 1 }, 'ko')?.id, 'shared')
  for (const e of [
    { ...wall, answer: -1 },
    { ...wall, note: '콘센트에 물이 들어갔어요' },
    { ...wall, diagnosis: { ...wall.diagnosis!, condition: 'retake' as const } },
    { ...example('leak'), answer: 2 },
    { ...example('drain'), answer: 2 },
  ]) {
    assert.equal(followQuestion(e, 'ko'), null)
    assert.equal(renderToStaticMarkup(h(Followup, { e, change: noop })), '')
  }
})
test('6개 언어의 요청서에 확정한 추가 답변만 넣고 보류·미응답·별도 상담에는 생략한다', () => {
  for (const lang of langs) {
    for (const kind of kinds)
      for (const answer of [0, 1, 2]) {
        if (emergency(kind, answer)) continue
        const e = { ...entry(kind, 'manual'), answer, follow: 0 }
        const q = followQuestion(e, lang)
        assert.ok(q?.selected)
        const msg = (follow: number | undefined, custom = false) =>
          draft({ ...e, follow }, lang, 'US', custom, false)
        assert.ok(msg(0).includes(q.selected))
        assert.ok(!msg(1).includes(q.selected))
        assert.equal(msg(2), msg(undefined))
        assert.equal(msg(0, true), msg(undefined, true))
        const html = renderToStaticMarkup(
          h(
            LocaleContext.Provider,
            { value: makeLocale(lang, 'US', noop) },
            h(Followup, { e, change: noop }),
          ),
        )
        assert.match(html, /aria-pressed="true"/)
        if (lang !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
      }
  }
})

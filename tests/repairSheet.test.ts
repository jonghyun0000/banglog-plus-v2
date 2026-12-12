import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { currentDraft, RepairSheet, SheetContent } from '../src/RepairSheet.tsx'
import { entry, example, type Entry } from '../src/state.ts'
import { langs, tag, type Lang } from '../src/locale.ts'
import { draft } from '../src/draft.ts'
import { itemName, itemsFor } from '../src/quoteCheck.ts'

function sheet(e: Entry, language: Lang, text: string, country = 'US', contactOnly = false) {
  return renderToStaticMarkup(createElement(SheetContent, { e, language, text, country, contactOnly }))
}

test('편집한 수신자 문구와 공종별 회신란만 6개 언어로 출력한다', () => {
  for (const language of langs) {
    for (const kind of ['leak', 'wallpaper', 'drain'] as const) {
      const e = example(kind)
      const note = 'private-SAMPLE'
      Object.assign(e, {
        note,
        image: note,
        afterPhoto: note,
        memo: note,
        room: note,
        actualCode: note,
        actualCost: 786031,
        done: true,
        currency: 'GBP',
        quotes: [{ name: note, cost: '654321', extra: note }],
      })
      const message = 'Corrected <img src=x> & <script>test</script>\nLine 2'
      const html = sheet(e, language, message)
      assert.ok(html.includes('lang="' + tag(language) + '"'))
      for (const item of itemsFor(e)) assert.ok(html.includes(itemName(item, language)))
      assert.match(html, /Corrected &lt;img src=x&gt; &amp; &lt;script&gt;test&lt;\/script&gt;\nLine 2/)
      assert.match(html, /GBP/)
      assert.doesNotMatch(html, /private-SAMPLE|786031|654321|<img|<script|undefined|NaN/)
      if (language !== 'ko') assert.doesNotMatch(html, /[가-힣]/)
    }
  }
})
test('수신자가 바뀌어도 통화를 언어에서 추측하지 않고 연락 전용이면 견적란을 생략한다', () => {
  const e = entry('drain', 'manual')
  e.answer = 0
  assert.match(sheet(e, 'ja', '確認', 'US'), /USD/)
  assert.match(sheet(e, 'en', 'Report', 'KR'), /KRW/)
  assert.doesNotMatch(sheet(e, 'ko', '점검', ''), /USD|KRW/)
  assert.doesNotMatch(sheet(e, 'ko', '점검', 'US', true), /USD|<table/)
  assert.equal(sheet(e, 'ko', '  '), '')
})
test('긴급 상황이나 재촬영 요청이면 미리보기 버튼과 인쇄 내용 모두 숨긴다', () => {
  const leak = example('leak')
  const cases: Entry[] = [
    { ...leak, answer: 2 },
    { ...leak, diagnosis: { ...leak.diagnosis!, urgent: true } },
    { ...leak, diagnosis: { ...leak.diagnosis!, emergency: 'electrical' } },
    { ...leak, diagnosis: { ...leak.diagnosis!, condition: 'retake' } },
  ]
  for (const e of cases) {
    assert.equal(sheet(e, 'en', 'blocked'), '')
    assert.equal(
      renderToStaticMarkup(
        createElement(RepairSheet, {
          e,
          language: 'en',
          country: 'US',
          text: 'blocked',
          contactOnly: false,
        }),
      ),
      '',
    )
  }
})
test('수정 후 증상이 바뀌면 현재 조건의 새 초안으로 교체한다', () => {
  const e = example('wallpaper')
  const original = draft(e, 'en', 'US', false, false)
  const edit = { base: original, value: 'Changed to a dry patch' }
  assert.equal(currentDraft(original, edit), edit.value)
  const wet = draft({ ...e, answer: 1 }, 'en', 'US', false, false)
  assert.notEqual(wet, original)
  assert.equal(currentDraft(wet, edit), wet)
  assert.match(wet, /moisture/)
  assert.equal(currentDraft(original, { ...edit, value: '' }), '')
})
test('선택한 경우에만 수신 언어로 예시도를 추가하고 확인하지 않은 치수는 출력하지 않는다', () => {
  const draw = (e: Entry, includeDiagram: boolean) =>
    renderToStaticMarkup(
      createElement(SheetContent, {
        e,
        language: 'es',
        text: 'Revisar',
        country: 'US',
        contactOnly: false,
        includeDiagram,
      }),
    )
  const leak = example('leak')
  assert.doesNotMatch(draw(leak, false), /<svg/)
  assert.match(draw(leak, true), /Esquema orientativo/)
  const paper = example('wallpaper')
  assert.doesNotMatch(draw(paper, true), /<svg|3[,.]6 m|8 cm/)
  assert.match(draw({ ...paper, measured: true }, true), /<svg/)
  assert.doesNotMatch(draw({ ...leak, answer: 2 }, true), /<svg/)
})

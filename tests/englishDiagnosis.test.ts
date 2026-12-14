import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LocaleContext, makeLocale } from '../src/locale'
import { Report } from '../src/Report'
import { draft, isTailored } from '../src/draft'
import { entry, type Entry } from '../src/state'
import { guessIssue } from '../src/triageSignals'

test('English fallback reads common maintenance requests without matching parts of unrelated words', () => {
  for (const [note, kind] of [
    ['The tenants reported a broken fridge.', 'fixture'],
    ['Silicon Valley tenants say the window will not open.', 'window'],
    ['The first-floor tenants have no hot water.', 'heating'],
    ['There are scratches on the first floor.', 'floor'],
    ['The A/C is blowing warm air.', 'fixture'],
    ['The tenants want to know about their deposit.', 'unknown'],
    ['The driveway is blocked.', 'unknown'],
    ['The traffic noise outdoors is getting worse.', 'unknown'],
    ['The deadbolt sticks.', 'fixture'],
    ['The silicone seal is cracked.', 'silicone'],
    ['Ants in the kitchen.', 'pest'],
    ['I saw roaches in the bedroom.', 'pest'],
  ]) assert.equal(guessIssue(note), kind, note)
})

const noop = () => {}
function checkReport(e: Entry) {
  const html = renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale('en', 'US', noop) },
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
  const visible = html.replace(/<[^>]+>/g, ' ').replaceAll('한국어', '')
  const message = draft(e, 'en', 'US', isTailored(e), false, 'office')
  assert.doesNotMatch(visible + message, /[가-힣]|undefined|NaN|₩|KRW/)
  return visible
}

test('English US reports and manager drafts translate internal fields after a save and reload', () => {
  const run = { model: 'test', ms: 900 }
  const typed: Entry = {
    ...entry('unknown', 'advice', 'Footsteps in the bedroom every night.'),
    run,
    advice: {
      kind: 'unknown',
      topic: 'impact_noise',
      area: '침실',
      pattern: '밤',
      title: '발걸음 소음',
      trade: '관리사무소',
      observation: '발걸음이 들려요',
      question: '얼마나 오래 들리나요?',
      steps: ['날짜', '시간', '관리실에 문의'],
      urgent: false,
    },
  }
  const photo: Entry = {
    ...entry('leak', 'photo', 'The ceiling has a brown stain.'),
    run,
    image: '/images/leak.webp',
    room: '거실',
    diagnosis: {
      kind: 'leak',
      quality: 'clear',
      sign: 'ceiling_water_mark',
      condition: 'inspect',
      title: '천장 얼룩',
      observation: '천장 물자국',
      reason: '원인 확인 필요',
      followUp: '점검',
      tone: '베이지',
      texture: '잔엠보',
      box: null,
    },
  }
  assert.match(checkReport(typed), /Bedroom · At night/)
  assert.match(checkReport(JSON.parse(JSON.stringify(typed))), /property manager/)
  assert.match(checkReport(photo), /water stain on the ceiling/)
  const notice = (room: string, answer: number) =>
    draft({ ...photo, answer, room }, 'en', 'US', false, false, 'office')
  assert.match(notice('거실', 1), /possible ceiling leak in the living room\. The area stays wet or drips\./)
  assert.doesNotMatch(notice('Private address', 0), /Private address|right away|brown stain/)
  checkReport(JSON.parse(JSON.stringify({ ...photo, answer: 1 })))
})

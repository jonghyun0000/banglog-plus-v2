import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emergencyIds,
  qualityIds,
  signIds,
  topicIds,
  type Advice,
  type Diagnosis,
} from '../src/diagnosis'
import { urgentText, guessIssue, localizeAdvice, localizeDiagnosis } from '../src/triageLocale'
import { analyzeTextSignals, hasSewageBackflow } from '../src/triageSignals'

const langs = ['en', 'ja', 'zh', 'es', 'vi'] as const
const d: Diagnosis = {
  kind: 'wallpaper',
  title: '벽지가 찢어졌어요',
  observation: '원본 관찰',
  reason: '원본 이유',
  followUp: '질문',
  condition: 'clear',
  tone: '아이보리',
  texture: '잔엠보',
  box: [12, 21, 25, 17],
}
const a: Advice = {
  kind: 'unknown',
  title: '생활 소음',
  trade: '관리사무소',
  observation: '기존 관찰',
  question: '질문',
  steps: ['첫째', '둘째', '셋째'],
  urgent: false,
}
function localized(...parts: string[]) {
  for (const text of parts) {
    assert.equal(typeof text, 'string')
    assert.ok(text.length > 0)
    assert.doesNotMatch(text, /[가-힣]|undefined|(?:119|112)|\|/)
  }
}
test('six languages: clear dangers, negated hazards and mixed positive/negative clauses', () => {
  const cases = [
    [
      '전선이 젖었어요',
      '가스 냄새는 없고 연기도 안 나요',
      '연기는 없지만 스파크가 튀어요',
      '벽지가 찢어졌어요',
    ],
    [
      'Water is dripping from a light fixture',
      'No smoke or sparks, just torn wallpaper',
      'No smoke, but I smell gas',
      'Torn wallpaper',
    ],
    [
      'コンセントが濡れています',
      'ガスの臭いはありません。壁紙が破れました',
      '煙はありませんが、火花が出ています',
      '壁紙の破れ',
    ],
    ['插座进水了', '没有烟雾，也没有火花', '没有烟，但是有煤气味', '墙纸撕裂'],
    [
      'El enchufe está mojado',
      'No hay humo ni chispas',
      'No hay humo pero huele a gas',
      'Papel pintado roto',
    ],
    [
      'Ổ cắm điện bị ướt',
      'Tôi không thấy khói hoặc tia lửa',
      'Không có khói nhưng có mùi gas',
      'Giấy dán tường bị rách',
    ],
  ]
  for (const [wet, denied, positive, wall] of cases) {
    assert.equal(urgentText(wet), true, wet)
    assert.equal(urgentText(denied), false, denied)
    assert.equal(urgentText(positive), true, positive)
    assert.equal(guessIssue(wall), 'wallpaper', wall)
  }
  for (const note of [
    '물기는 없어요',
    'The wall is not wet',
    '壁紙が濡れていません',
    '没有漏水',
    'No hay humedad',
    'Không bị ướt',
  ])
    assert.equal(analyzeTextSignals(note).damp, false, note)
  assert.equal(urgentText('Smoke detector batteries are low'), false)
  assert.equal(urgentText('No smoke, but 콘센트에서 불꽃이 튀어요'), true)
})
test('all translated advice topics, safety routes and prior records have complete localized copy', () => {
  for (const lang of langs) {
    for (const topic of [...topicIds, undefined]) {
      const r = localizeAdvice({ ...a, topic, area: '화장실', pattern: '반복' }, lang)
      localized(r.title, r.trade, r.question, r.observation, ...r.steps)
    }
    for (const emergency of emergencyIds.filter((x) => x !== 'none')) {
      const r = localizeAdvice({ ...a, urgent: true, emergency }, lang)
      localized(r.title, r.trade, r.question, r.observation, ...r.steps)
      const u = localizeDiagnosis({ ...d, urgent: true, emergency }, lang)
      localized(u.title, u.reason, u.observation, u.followUp)
    }
  }
  const kr = localizeAdvice(
    { ...a, urgent: true, trade: '112', steps: ['119에 신고', '112에 연락', '안내'] },
    'ko',
  )
  assert.doesNotMatch([kr.trade, ...kr.steps].join(' '), /112|119/)
  assert.doesNotMatch(localizeDiagnosis({ ...d, followUp: '119에 신고하세요.' }, 'ko').followUp, /119/)
  assert.equal(a.title, '생활 소음')
})
test('photo observations and retake reasons are localized without changing the material match or box', () => {
  for (const lang of langs) {
    for (const sign of [...signIds, undefined]) {
      const r = localizeDiagnosis({ ...d, sign }, lang)
      localized(r.title, r.observation, r.reason, r.followUp)
      assert.deepEqual([r.tone, r.texture, r.box], [d.tone, d.texture, d.box])
    }
    for (const quality of qualityIds) {
      const r = localizeDiagnosis({ ...d, quality, condition: 'retake', box: null }, lang)
      localized(r.title, r.observation, r.reason, r.followUp)
    }
  }
  assert.match(localizeDiagnosis(d, 'en').title, /Torn wallpaper/)
  assert.match(localizeAdvice(a, 'en').title, /noise/)
})

test('가스와 천장 처짐의 활용형을 놓치지 않고 부정 표현은 제외한다', () => {
  for (const note of [
    '가스가 샙니다',
    '부엌에서 가스가 샜어요',
    '경보가 나고 가스가 누설됩니다',
    '가스경보기가 울려요',
    'I smell natural gas',
    'Natural gas is leaking from my stove',
  ])
    assert.equal(analyzeTextSignals(note).urgent, 'gas_smoke', note)
  for (const note of [
    '천장이 처졌어요',
    '천장이 처집니다',
    '천장 처짐이 있어요',
    '天井がたわんでいます',
    '天花板下垂',
    'El techo se está hundiendo',
    'Trần nhà bị võng',
  ])
    assert.equal(analyzeTextSignals(note).urgent, 'falling', note)
  for (const note of [
    '침수는 없어요',
    '가스가 새지 않아요',
    '가스 경보기가 울리지 않아요',
    '천장이 처지지 않았습니다',
    'I do not smell natural gas',
    'The ceiling is not sagging',
    'The gas is not leaking',
  ])
    assert.equal(urgentText(note), false, note)
  assert.equal(analyzeTextSignals('침수는 없지만 가스가 샙니다').urgent, 'gas_smoke')
})

test('물과 전기 설비의 접촉을 다국어로 감지하고 색상 표현을 조명으로 오인하지 않는다', () => {
  for (const note of [
    '콘센트에 물이 들어갔어요',
    '전등에서 물방울이 뚝뚝 떨어집니다',
    '콘센트에서 물이 나와요',
    '멀티탭에 물이 튀었어요',
    '누수는 없지만 콘센트에 물이 들어갔어요',
    'Water is pouring from an outlet',
    'Water is entering a light switch',
    'コンセントに水が入った',
    '電気から水が漏れています',
    '插座进水了',
    'Sale agua del enchufe',
    'Nước vào ổ cắm',
  ])
    assert.equal(analyzeTextSignals(note).urgent, 'electrical', note)
  for (const note of [
    '콘센트에 물이 들어가지 않았어요',
    'コンセントに水が入っていません',
    'light brown water stain',
    'light blue wallpaper is wet',
    'A water stain on a light-grey wall',
    '전기 온수기에서 따뜻한 물이 나와요',
  ])
    assert.equal(urgentText(note), false, note)
  assert.equal(analyzeTextSignals('A light brown water stain near a light fixture').urgent, 'electrical')
})

test('오수 역류와 단순 악취·느린 배수는 다르게 안내한다', () => {
  for (const note of [
    '오수가 넘쳐요',
    '배수구에서 오수가 역류해요',
    '변기 물이 넘쳐요',
    'Sewage is backing up in my bathroom',
    'The toilet is overflowing',
    '汚水が逆流しています',
    '污水倒灌',
    'Las aguas residuales se desbordan',
    'Nước thải trào ngược',
  ]) {
    assert.equal(hasSewageBackflow(note), true, note)
    assert.equal(urgentText(note), true, note)
    assert.equal(guessIssue(note), 'drain', note)
    assert.equal(analyzeTextSignals(note).urgent, 'none', note)
  }
  for (const note of [
    '오수 역류는 없어요. 물만 천천히 빠져요',
    '변기가 넘치지 않아요',
    '하수구 냄새가 나요',
    'No sewage backup, just a slow drain',
    'There is a sewage smell',
    '汚水の逆流はありません',
    '没有污水倒灌',
    'Sin desbordamiento de aguas residuales',
    'Nước thải không trào ngược',
  ])
    assert.equal(hasSewageBackflow(note), false, note)
  assert.equal(analyzeTextSignals('오수가 넘치고 전선이 젖었어요').urgent, 'electrical')
})

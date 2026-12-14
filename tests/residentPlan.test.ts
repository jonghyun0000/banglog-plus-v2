import { guideRequest } from '../src/resultGuide'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { library } from '../server/caseLibrary'
import { Report } from '../src/Report'
import { entry, example, type Entry } from '../src/state'
import { langs, makeLocale, LocaleContext, type Lang } from '../src/locale'
import { bases } from '../src/residentBasis'
import sources from '../src/residentSources.json'
import { planForResident, regionFor, residentIssue, causesFor, situationIds } from '../src/residentPlan'
import { payerText, proofText, routeText, contactText, causeText } from '../src/residentWords'
import { draft } from '../src/draft'
const noop = () => {}
function report(e: Entry, country = 'KR', lang: Lang = 'ko') {
  return render(
    h(
      LocaleContext.Provider,
      { value: makeLocale(lang, country, noop) },
      h(Report, {
        e,
        history: [],
        change: noop,
        save: noop,
        region: '',
        setRegion: noop,
        retry: noop,
        manual: noop,
      }),
    ),
  )
}

test('KR and CA explanations use real records from the local court collections, without the full case text', () => {
  const ids = new Set<string>()
  for (const [key, b] of Object.entries(bases)) {
    const jurisdiction = key.startsWith('kr') ? 'KR' : 'US-CA'
    assert.ok(new URL(b.url).protocol === 'https:')
    assert.ok(b.text.length === langs.length && b.text.every((s) => s.trim().length > 12))
    for (const id of b.ids) {
      ids.add(id)
      const record = library[jurisdiction].find((c) => c.id === id)
      assert.ok(record)
      const { court, date, number, url } = record
      assert.deepEqual(sources[id as keyof typeof sources], { court, date, number, url })
    }
  }
  assert.deepEqual([...ids].sort(), Object.keys(sources).sort())
})

test('No language or US-wide assumption selects California. A stale region cannot override the selected country', () => {
  const e = example('leak')
  assert.equal(regionFor(e, ''), undefined)
  assert.equal(regionFor(e, 'US'), undefined)
  assert.equal(regionFor({ ...e, caseScope: 'KR' }, 'US'), undefined)
  assert.equal(regionFor({ ...e, caseScope: 'US-CA' }, 'KR'), 'KR')
  assert.equal(regionFor({ ...e, caseScope: 'US-CA' }, 'US'), 'US-CA')
  assert.equal(regionFor({ ...e, caseScope: 'US-CA' }, 'CA'), undefined)
  for (const lang of langs) assert.doesNotMatch(report(e, '', lang), /precSeq|case\.law|2023가단4254/)
})

test('Costs, responsibility and recipients change independently. A wet finish becomes a leak, not cosmetic wear', () => {
  const dry = example('wallpaper')
  const wet = { ...dry, answer: 1 }
  const leak = planForResident(wet, 'KR')
  assert.equal(leak.issue, 'leak')
  assert.equal(leak.basis, 'krLeak')
  assert.equal(leak.payer, 'leak')
  assert.deepEqual(leak.recipients, ['office', 'landlord'])
  assert.deepEqual(leak.proof, ['spread', 'pipe', 'split'])
  const rental = planForResident({ ...wet, residentRole: 'tenant' }, 'KR')
  assert.equal(rental.payer, 'rentalLeak')
  const shared = planForResident(
    { ...wet, residentRole: 'owner', repairCause: 'shared', caseScope: 'US-CA' },
    'US',
  )
  assert.equal(shared.payer, 'hoa')
  assert.equal(shared.basis, 'caShared')
  assert.ok(shared.proof.includes('boundary'))
  assert.deepEqual(shared.recipients, ['office'])
  const neighbor = planForResident({ ...wet, repairCause: 'neighbor' }, 'KR')
  assert.equal(neighbor.payer, 'neighbor')
  assert.equal(neighbor.recipients[0], 'office')
  assert.equal(planForResident({ ...dry, repairCause: 'neighbor' }, 'KR').cause, 'unknown')
  assert.equal(planForResident({ ...dry, repairCause: 'accident' }, 'KR').basis, 'krAccident')
  assert.equal(planForResident({ ...dry, repairCause: 'wear', caseScope: 'US-CA' }, 'US').basis, 'caFinish')
  assert.equal(planForResident({ ...dry, residentRole: 'owner' }, 'KR').basis, undefined)
  assert.equal(planForResident({ ...dry, residentRole: 'owner' }, 'KR').recipients[0], 'provider')
  assert.equal(planForResident({ ...example('drain'), answer: 1 }, 'KR').recipients[0], 'office')
})

test('Specific evidence, multilingual copy and regional grounds exist across all flows', () => {
  const samples: Entry[] = [
    example('leak'),
    example('drain'),
    example('moisture'),
    entry('unknown', 'advice', '층간소음'),
    example('wallpaper'),
    entry('unknown', 'advice', '보증금 차감'),
    entry('unknown', 'manual', '시공 하자보수'),
    example('heating'),
  ]
  assert.deepEqual(samples.map(residentIssue), situationIds)
  const keys = new Set<string>()
  for (const sample of samples) {
    const issue = residentIssue(sample)
    for (const residentRole of [undefined, 'tenant', 'owner'] as const)
      for (const repairCause of [undefined, ...causesFor(issue)])
        for (const caseScope of [undefined, 'KR', 'US-CA'] as const) {
          const p = planForResident({ ...sample, residentRole, repairCause, caseScope }, '')
          if (p.basis) {
            keys.add(p.basis)
            assert.ok(p.place && p.basis.startsWith(p.place === 'KR' ? 'kr' : 'ca'))
          }
          assert.equal(new Set(p.proof).size, 3)
          assert.ok(p.recipients.length >= 1)
          for (const text of [
            payerText[p.payer],
            routeText[p.route],
            causeText[p.cause],
            ...p.proof.map((id) => proofText[id]),
            ...p.recipients.map((r) => contactText[r]),
          ]) {
            assert.ok(text.length === 6 && text.every((x) => x.trim().length > 0))
          }
        }
  }
  assert.deepEqual([...keys].sort(), Object.keys(bases).sort())
})

test('Unconfirmed and hazardous reports never encourage documenting, disputing or sending', () => {
  const leak = example('leak')
  for (const e of [
    entry('leak', 'manual'),
    { ...leak, answer: 2 },
    { ...leak, diagnosis: { ...leak.diagnosis!, condition: 'retake' as const } },
    { ...example('wallpaper'), note: '가스 냄새가 나요' },
    { ...example('drain'), answer: 2 },
  ]) {
    assert.doesNotMatch(report(e), /residentGuide|repair-draft|lawNotes/)
  }
  const ready = report({ ...leak, residentProof: ['pipe', 'unrelated'] })
  assert.match(ready, /1 \/ 3/)
  assert.match(ready, /2023가단4254/)
  assert.match(ready, /99가단22374/)
  assert.doesNotMatch(ready, /static\.case\.law/)
})

test('Move-out deductions go to the landlord, never a contractor. Restoration alone does not reclassify a leak', () => {
  const e: Entry = {
    ...entry('unknown', 'advice'),
    advice: {
      title: '보증금 공제',
      kind: 'unknown',
      trade: '집주인',
      topic: 'deposit',
      question: '?',
      steps: ['입주', '견적', '서면'],
      urgent: false,
      observation: '정산',
    },
  }
  const html = report(e)
  assert.match(html, /보증금에서 빼도 되나요/)
  assert.match(html, /항목별 금액과 산정 근거/)
  assert.doesNotMatch(
    html,
    /id="task-costs"|id="task-nearby"|id="task-office"|id="quote-check"|>수리 업체<|>출장비</,
  )
  assert.equal(residentIssue({ ...example('leak'), note: '누수로 인한 벽지 원상복구' }), 'leak')
  assert.equal(
    residentIssue({ ...example('wallpaper'), note: '퇴거 시 보증금에서 수리비를 차감한다고 합니다' }),
    'deposit',
  )
})

test('Only bounded reported area and time are included in drafts, with the chosen room taking priority', () => {
  const e: Entry = {
    ...entry('unknown', 'advice', 'PRIVATE'),
    advice: {
      kind: 'unknown',
      topic: 'noise',
      area: '거실',
      pattern: '밤',
      title: '층간소음',
      trade: '관리사무소',
      urgent: false,
      steps: ['', '', ''],
      question: '?',
      observation: 'PRIVATE',
    },
  }
  const m = draft(e, 'en', 'KR', true, true, 'office')
  assert.match(m, /Living room/)
  assert.match(m, /At night/)
  assert.doesNotMatch(m, /PRIVATE|[가-힣]/)
  const room = draft({ ...e, room: '침실' }, 'ko', 'KR', true, true, 'office')
  assert.match(room, /침실/)
  assert.doesNotMatch(room, /거실/)
  assert.match(draft(example('leak'), 'ko', 'KR', false, false, 'office'), /점검서/)
})

test('ready reports surface the next action and request AI case comparison without resending notes', () => {
  const e = { ...example('leak'), note: '윗집 천장 누수, 전화번호 12345', image: 'test-photo' }
  assert.equal(guideRequest(e, ''), null)
  assert.equal(guideRequest(e, 'US'), null)
  assert.equal(guideRequest(e, 'JP'), null)
  assert.deepEqual(guideRequest(e, 'KR'), { jurisdiction: 'KR', guide: 'leak', publicGuide: true })
  const allowed = { ...e, source: 'photo' as const, run: { ms: 20, model: 'test', caseConsent: true } }
  const q = guideRequest(allowed, 'KR')
  assert.deepEqual(q, {
    jurisdiction: 'KR',
    guide: 'leak',
    review: true,
    consent: true,
    facts: ['ceiling', 'upstairs'],
  })
  assert.doesNotMatch(JSON.stringify(q), /12345|test-photo|누수/)
  assert.equal(guideRequest({ ...allowed, caseScope: 'US-CA' }, 'US')?.jurisdiction, 'US-CA')
  assert.equal(guideRequest({ ...allowed, done: true }, 'KR'), null)
  assert.equal(guideRequest(example('wallpaper'), 'KR')?.guide, 'finish')
  assert.equal(guideRequest({ ...example('wallpaper'), answer: 1 }, 'KR')?.guide, 'leak')
  for (const lang of langs) {
    const html = report(allowed, 'KR', lang)
    assert.ok(html.includes('class="guideMatch"'))
    assert.ok(html.indexOf('class="guideActions') < html.indexOf('class="residentGuide'))
    assert.doesNotMatch(report({ ...allowed, answer: 2 }, 'KR', lang), /guideActions|guideMatch/)
  }
})

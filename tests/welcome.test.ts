import assert from 'node:assert/strict'
import test from 'node:test'
import { showWelcome } from '../src/welcomePolicy'
import { draft } from '../src/draft'
import { langs } from '../src/locale'
import { example } from '../src/state'
import { guideFor } from '../src/guideLocale'
import { planForResident } from '../src/residentPlan'
test('first home visit and explicit email demo, without hijacking a shared deep link', () => {
  assert.ok(showWelcome('', '', ''))
  assert.ok(!showWelcome('', '?lang=en', '1'))
  assert.ok(showWelcome('', '?lang=en&demo=1', '1'))
  assert.ok(showWelcome('#home', '?demo=1', '1'))
  for (const hash of [
    '#leak',
    '#drain',
    '#report',
    '#admin',
    '#house',
    '#connect/123',
    '#desk/a',
    '#work/abc',
    '#records',
    '#gallery',
    '#nearby',
  ]) {
    assert.equal(showWelcome(hash, '?lang=en&demo=1', ''), false)
  }
})
test('the leak example switches both the recommendation and the management draft in all languages', () => {
  const sample = { ...example('leak'), caseScope: 'US-CA' as const, residentRole: 'tenant' as const }
  for (const lang of langs) {
    const guide = guideFor('leak', lang)
    assert.notEqual(guide.first[0], guide.first[1])
    for (const answer of [0, 1]) {
      const e = { ...sample, answer }
      const to = planForResident(e, 'US').recipients[0]
      assert.equal(to, 'office')
      const text = draft(e, lang, 'US', false, false, to)
      assert.ok(text.includes(guide.options[answer]))
      assert.ok(!text.includes(guide.options[1 - answer]))
    }
  }
})

import { demoStage, receiveSample, sampleRequest, nextDemo, visitSlot } from '../src/tourTicket'
test('manager demo works for returning visitors and preserves private deep links', () => {
  assert.ok(showWelcome('', '?lang=en&demo=manager', '1'))
  for (const path of ['#desk/private', '#work/abc', '#admin', '#leak', '#connect/xyz'])
    assert.equal(showWelcome(path, '?demo=manager', ''), false)
})
test('demo preserves the submitted text, provider and time across handoff and follow-up', () => {
  for (const lang of langs)
    for (const answer of [0, 1]) {
      const entry = {
        ...example('leak'),
        answer,
        residentRole: 'tenant' as const,
        caseScope: 'US-CA' as const,
      }
      const ticket = receiveSample(entry, lang)
      assert.equal(ticket.brief, sampleRequest(entry, lang))
      if (lang === 'en') {
        assert.match(ticket.brief, /Unit 4B/)
        assert.match(ticket.brief, answer ? /right away/ : /dry stain/)
      } else assert.equal(ticket.brief, draft(entry, lang, 'US', false, false, 'office'))
      assert.equal(ticket.wet, answer === 1)
      assert.equal(nextDemo(ticket, { type: 'confirm' }), ticket)
      const picked = nextDemo(ticket, { type: 'pick', id: 'B' })
      const assigned = nextDemo(picked, { type: 'assign' })
      assert.equal(assigned.status, 'assigned')
      assert.equal(visitSlot(assigned).date, answer ? '9:45 AM' : '1:00 PM')
      assert.equal(nextDemo(assigned, { type: 'pick', id: 'A' }), assigned)
      assert.deepEqual(nextDemo(assigned, { type: 'edit' }), picked)
      const done = nextDemo(assigned, { type: 'report' })
      assert.equal(done.status, 'finished')
      const closed = nextDemo(done, { type: 'confirm' })
      assert.equal(closed.status, 'closed')
      assert.equal(nextDemo(closed, { type: 'assign' }), closed)
      const ongoing = nextDemo(done, { type: 'reopen' })
      assert.equal(ongoing.status, 'assigned')
      assert.equal(nextDemo(ongoing, { type: 'report' }), ongoing)
      const visit = nextDemo(ongoing, { type: 'returnVisit' })
      assert.equal(visitSlot(visit).date, '4:00 PM')
      assert.equal(visit.selected, 'B')
      const second = nextDemo(visit, { type: 'report' })
      const resolved = nextDemo(second, { type: 'confirm' })
      assert.equal(resolved.id, ticket.id)
      assert.equal(resolved.brief, ticket.brief)
      assert.equal(resolved.status, 'closed')
      assert.ok(resolved.repeat)
      const review = nextDemo(second, { type: 'reopen' })
      assert.equal(review.status, 'assigned')
      assert.equal(nextDemo(review, { type: 'returnVisit' }), review)
    }
})

test('opening resident preview preserves team B, changing the issue or restarting resets it', () => {
  for (const language of langs) {
    const wet = { ...example('leak'), answer: 1 }
    const a = receiveSample(wet, 'en')
    const b = nextDemo(a, { type: 'pick', id: 'B' })
    const localized = receiveSample(wet, language)
    const back = nextDemo(b, { type: 'receive', ticket: localized })
    assert.equal(back.selected, 'B')
    assert.equal(back.brief, localized.brief)
    assert.equal(visitSlot(back).price, 350)
    const dry = receiveSample({ ...wet, answer: 0 }, language)
    assert.equal(nextDemo(back, { type: 'receive', ticket: dry }).selected, 'A')
    assert.equal(nextDemo(back, { type: 'receive', ticket: { ...localized, id: 'BL-2' } }).selected, 'A')
    let s = nextDemo(back, { type: 'assign' })
    assert.equal(demoStage(s), 1)
    for (const type of ['report', 'reopen', 'returnVisit', 'report', 'reopen'] as const) {
      s = nextDemo(s, { type })
      assert.equal(demoStage(s), 2)
      assert.equal(s.selected, 'B')
    }
    assert.equal(visitSlot(s).date, '4:00 PM')
    assert.equal(nextDemo(s, { type: 'receive', ticket: localized }).selected, 'A')
  }
})

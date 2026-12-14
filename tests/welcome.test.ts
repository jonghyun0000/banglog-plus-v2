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

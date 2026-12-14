import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ManagerTour } from '../src/ManagerTour'
import { makeLocale, langs, LocaleContext, type Lang } from '../src/locale'
import { example } from '../src/state'
import { receiveSample, nextDemo, type DemoTicket } from '../src/tourTicket'

const noop = () => {}
function manager(ticket: DemoTicket, lang: Lang) {
  return renderToStaticMarkup(
    h(
      LocaleContext.Provider,
      { value: makeLocale(lang, 'US', noop) },
      h(ManagerTour, { ticket, dispatch: noop, resident: noop, restart: noop, close: noop, photo: noop }),
    ),
  )
}

test('optional manager feedback follows the outcome and is a local preview when tracking is unavailable', () => {
  for (const lang of langs) {
    const request = receiveSample(example('leak'), lang)
    const assigned = nextDemo(request, { type: 'assign' })
    const finished = nextDemo(assigned, { type: 'report' })
    const closed = nextDemo(finished, { type: 'confirm' })
    const follow = nextDemo(finished, { type: 'reopen' })
    const revisit = nextDemo(follow, { type: 'returnVisit' })
    const escalation = nextDemo(nextDemo(revisit, { type: 'report' }), { type: 'reopen' })
    for (const state of [request, assigned, finished, follow, revisit]) {
      assert.doesNotMatch(manager(state, lang), /demoFeedback/)
    }
    for (const state of [closed, escalation]) {
      const html = manager(state, lang)
      assert.match(html, /demoFeedback/)
      assert.match(html, /feedbackOptions/)
      assert.doesNotMatch(html, /feedbackThanks|feedbackRetry|undefined/)
      assert.ok(html.indexOf('demoFeedback') < html.indexOf('tourControls'))
      if (lang === 'en') {
        assert.match(html, /Feedback won’t be sent/)
        assert.match(html, /Could you send a plumber/)
        assert.doesNotMatch(html, /[가-힣]/)
      }
    }
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ManagerTour } from '../src/ManagerTour'
import { choices } from '../src/insightModel'
import { makeLocale, langs, LocaleContext, tag, type Lang } from '../src/locale'
import { example } from '../src/state'
import { accessQuestion, receiveSample, nextDemo, type DemoTicket } from '../src/tourTicket'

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
      const notice = html.match(/<fieldset[^>]*aria-describedby="([^"]+)"/)?.[1]
      assert.ok(notice && html.includes(`<small id="${notice}">`), 'link the submission notice to the choices')
      assert.match(html, /role="status" tabindex="-1" aria-live="polite"/i)
      const buttons = html.match(/<div class="feedbackOptions">([\s\S]*?)<\/div>/)?.[1]
      assert.ok(buttons)
      const answers = [...buttons.matchAll(/<button[^>]*value="([^"]+)"[^>]*>([^<]+)<\/button>/g)]
      assert.deepEqual(answers.map(([, id]) => id), [...choices])
      assert.equal(new Set(answers.map(([, , label]) => label.trim())).size, choices.length)
      assert.doesNotMatch(html, /feedbackNeeds|feedbackThanks|feedbackRetry|undefined/)
      assert.ok(html.indexOf('demoFeedback') < html.indexOf('tourControls'))
      if (lang === 'en') {
        assert.match(html, /Feedback won’t be sent/)
        assert.match(html, /before sending a plumber/)
        assert.match(buttons, /Nothing else/)
        assert.match(buttons, /When it started/)
        assert.doesNotMatch(html, /[가-힣]/)
      }
    }
  }
})

test('the reply action names its target language and updates only the resident message', () => {
  for (const original of langs) {
    const request = receiveSample(example('leak'), original)
    const assigned = nextDemo(request, { type: 'assign' })
    for (const ui of langs) {
      const html = manager(assigned, ui)
      const button = html.match(/<button [^>]*class="deskLang"[^>]*>[\s\S]*?<\/button>/)?.[0]
      assert.ok(button)
      assert.doesNotMatch(button, /aria-pressed/)
      const target = original !== ui ? original : ui === 'en' ? 'es' : 'en'
      const name = new Intl.DisplayNames([tag(ui)], { type: 'language' }).of(tag(target))!
      const label = button.match(/aria-label="([^"]+)"/)?.[1]
      assert.ok(label && label.includes(name) && label !== name)
      if (ui === 'en') assert.equal(label, `Show reply in ${name}`)
      const id = button.match(/aria-controls="([^"]+)"/)?.[1]
      assert.ok(id)
      const region = `<div id="${id}" lang="${tag(ui)}" aria-live="polite" aria-atomic="true">`
      assert.ok(html.indexOf(region) > html.indexOf(button))
      assert.ok(html.includes(`<p lang="${tag(original)}">`))
    }
  }
})

test('asking about entry is optional and stays with this sample, separate from the survey', () => {
  for (const lang of langs) {
    const sample = { ...example('leak'), answer: 1 }
    const request = receiveSample(sample, lang)
    const picked = nextDemo(request, { type: 'pick', id: 'B' })
    const skipped = nextDemo(picked, { type: 'assign' })
    assert.equal(skipped.status, 'assigned')
    assert.equal(skipped.checkedAccess, false)
    assert.equal(nextDemo(skipped, { type: 'checkAccess' }), skipped)

    const checked = nextDemo(picked, { type: 'checkAccess' })
    assert.equal(checked.checkedAccess, true)
    assert.equal(checked.brief, request.brief)
    assert.equal(checked.selected, 'B')
    assert.equal(nextDemo(checked, { type: 'checkAccess' }), checked)
    assert.equal(nextDemo(checked, { type: 'receive', ticket: request }).checkedAccess, true)
    const dry = receiveSample({ ...sample, answer: 0 }, lang)
    assert.equal(nextDemo(checked, { type: 'receive', ticket: dry }), dry)
    assert.equal(nextDemo(checked, { type: 'receive', ticket: { ...request, id: 'BL-2' } }).checkedAccess, false)
    assert.ok(manager(checked, lang).includes(accessQuestion(lang)))
    assert.doesNotMatch(manager(checked, lang), /demoFeedback|feedbackOptions/)

    const assigned = nextDemo(checked, { type: 'assign' })
    assert.deepEqual(nextDemo(assigned, { type: 'edit' }), checked)
    assert.notEqual(manager(assigned, lang), manager(skipped, lang))
    const finished = nextDemo(assigned, { type: 'report' })
    const closed = nextDemo(finished, { type: 'confirm' })
    assert.match(manager(closed, lang), /deskAccessNote/)
    assert.doesNotMatch(manager(closed, lang), /aria-pressed="true"|feedbackThanks/)
    assert.equal(nextDemo(closed, { type: 'receive', ticket: request }), request)
    const follow = nextDemo(finished, { type: 'reopen' })
    assert.match(manager(follow, lang), /deskAccessNote/)
    const revisit = nextDemo(follow, { type: 'returnVisit' })
    assert.equal(manager(revisit, lang), manager({ ...revisit, checkedAccess: false }, lang))
  }
})

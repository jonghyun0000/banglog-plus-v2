import assert from 'node:assert/strict'
import test from 'node:test'
import { languageUrl, linkLanguage, selectLanguage } from '../src/locale'

test('a supported language in a shared link overrides a saved preference, other links respect it', () => {
  for (const q of ['?lang=en', '?demo=1&lang=en-US', '?lang=EN_us&demo=manager']) {
    assert.equal(linkLanguage(q) ?? selectLanguage('ko'), 'en')
  }
  for (const q of ['', '?demo=1', '?lang=', '?lang=constructor', '?lang=xx']) {
    assert.equal(linkLanguage(q) ?? selectLanguage('ko'), 'ko')
  }
  assert.equal(linkLanguage('?lang=ko-KR'), 'ko')
  assert.equal(linkLanguage('') ?? selectLanguage(), 'en')
})
test('history navigation keeps the active language and preserves unrelated parameters and private hashes', () => {
  for (const route of ['#home', '#leak', '#desk/office', '#work/abc']) {
    const url = 'https://example.org/?lang=ko&demo=1&source=email' + route
    assert.equal(languageUrl(url, 'en'), url.replace('lang=ko', 'lang=en'))
    const bare = 'https://example.org/' + route
    assert.equal(languageUrl(bare, 'en'), bare)
    assert.equal(languageUrl(bare, 'en', true), 'https://example.org/?lang=en' + route)
  }
})

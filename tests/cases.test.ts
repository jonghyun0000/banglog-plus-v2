import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { once } from 'node:events'
import { createServer, type RequestListener } from 'node:http'
import { library, inventory, searchCases, matchesSignal } from '../server/caseLibrary'
import { validatedReview, createCaseHandler } from '../server/caseReview'
import { createDiagnosisHandler } from '../server/diagnosis'
import { byIssue, issues, scopes, suggestCase, caseForReadout, type CaseResult } from '../src/caseQuery'
import { astraModel } from '../server/model'
import { type Diagnosis } from '../src/diagnosis'

test('Each jurisdiction has at least 200 distinct source opinions and 20 in each of 10 non-overlapping categories', () => {
  const rows = Object.values(library).flat()
  const excluded = new Set([3954328, 1180094, 1977057, 4516615, 277035, 2284096].map((n) => 'ca-cap-' + n))
  assert.ok(rows.every((row) => !excluded.has(row.id)))
  for (const key of ['id', 'hash', 'number', 'url', 'excerpt'] as const)
    assert.equal(new Set(rows.map((c) => c[key])).size, rows.length, key)
  for (const group of inventory()) {
    assert.ok(group.count >= 200)
    assert.equal(Object.keys(group.topics).length, 10)
    assert.ok(Object.values(group.topics).every((n) => n >= 20))
    assert.equal(
      Object.values(group.topics).reduce((a, b) => a + b),
      group.count,
    )
  }
  for (const jurisdiction of scopes)
    for (const c of library[jurisdiction]) {
      const u = new URL(c.url)
      assert.equal(u.protocol, 'https:')
      assert.equal(u.username + u.password, '')
      assert.ok(c.court && c.source && c.title)
      assert.equal(new Date(c.date).toISOString().slice(0, 10), c.date)
      assert.match(c.hash, /^[a-f0-9]{64}$/)
      assert.ok(c.excerpt.length >= 20 && c.excerpt.length <= 600, c.id)
      assert.doesNotMatch(c.excerpt, /[<>]|[\w.-]+@[\w.-]+\.\w+|\d{6}-[1-4]\d{6}|01[016789]-\d{3,4}-\d{4}/)
      if (jurisdiction === 'KR') {
        assert.equal(c.url, 'https://www.law.go.kr/precInfoP.do?precSeq=' + c.id.substring(3))
        assert.ok(['판시사항', '전문', '판결요지'].includes(c.section!))
      } else {
        assert.ok(['static.case.law', 'law.justia.com', 'supreme.courts.ca.gov'].includes(u.hostname))
        assert.ok(c.id.startsWith('ca-'))
      }
    }
})

test('Pagination covers the entire collection, each jurisdiction remains separate and a symptom must match the passage', () => {
  for (const jurisdiction of scopes) {
    const ids = new Set<string>()
    for (const issue of issues) {
      let offset = 0
      do {
        const page = searchCases({ jurisdiction, issue, offset })
        assert.ok(page.cases.length > 0 && page.cases.length <= 3)
        for (const r of page.cases) {
          assert.ok(!ids.has(r.id))
          ids.add(r.id)
          assert.ok(library[jurisdiction].some((c) => c.id === r.id))
        }
        offset += page.cases.length
        if (offset >= page.total) break
      } while (offset < 500)
      for (const specific of byIssue[issue]) {
        const response = searchCases({ jurisdiction, issue, specific })
        for (const c of response.cases) assert.ok(matchesSignal(c.excerpt, specific))
      }
    }
    assert.equal(ids.size, library[jurisdiction].length)
  }
  assert.throws(() => searchCases({ jurisdiction: 'KR', issue: 'water', specific: 'noise' }))
})
test('Housing context distinguishes an upstairs leak from mold, noisy neighbors and an unrelated cost question', () => {
  const result = (note: string) => searchCases({ jurisdiction: 'KR', ...suggestCase('unknown', note)! })
  assert.equal(result('윗집 화장실 누수로 천장이 젖었어요').cases[0].id, 'kr-242117')
  assert.equal(result('임차한 집 벽지에 곰팡이').cases[0].id, 'kr-174940')
  assert.ok(result('층간소음').cases.some((c) => c.id === 'kr-238711'))
  assert.equal(result('Security deposit refund').issue, 'deposit')
  for (const note of ['층간소음', 'noisy neighbors', '騒音', '噪音', 'ruido', 'tiếng ồn'])
    assert.equal(suggestCase('unknown', note)?.specific, 'noise')
  assert.equal(suggestCase('unknown', '총 얼마인가요?'), null)
  const d = { kind: 'leak', condition: 'clear' } as Diagnosis
  assert.equal(caseForReadout(undefined, '누수', d), null)
  assert.equal(caseForReadout('KR', '누수', { ...d, urgent: true }), null)
  assert.equal(caseForReadout('KR', '누수', { ...d, condition: 'retake' }), null)
})
test('A model cannot invent references, swap passages, add legal conclusions or link outside the supplied set', () => {
  const data = searchCases({ jurisdiction: 'KR', issue: 'water', specific: 'leak' })
  const raw = { choice: '1', quote: data.cases[0].excerpt.slice(0, 58), check: 'scope' }
  assert.ok(validatedReview(data, raw))
  const omitted = 'plaintiffs […] discovered a water leak in their home'
  assert.equal(
    validatedReview({ ...data, cases: [{ ...data.cases[0], excerpt: omitted }] }, { ...raw, quote: omitted }),
    null,
  )
  assert.equal(suggestCase('leak', '임대인이 위층 물 새는 수리를 거부합니다')?.specific, 'leak')
  for (const change of [
    { choice: '0' },
    { choice: 'none' },
    { choice: '2' },
    { quote: 'The upstairs resident is always responsible.' },
    { quote: '누수' },
    { quote: '' },
    { url: 'https://invalid.example' },
    { check: 'damages' },
    { conclusion: 'liable' },
  ]) {
    assert.equal(validatedReview(data, { ...raw, ...change }), null)
  }
})
async function endpoint(t: TestContext, listener: RequestListener, path = '/api/cases') {
  const server = createServer(listener).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const url = 'http://127.0.0.1:' + addr.port + path
  return (body?: unknown) =>
    fetch(
      url,
      body === undefined
        ? {}
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    )
}
function response(reading: unknown) {
  return Response.json({
    id: 'test_response',
    status: 'completed',
    output: [
      {
        type: 'message',
        role: 'assistant',
        status: 'completed',
        id: 'test_message',
        content: [{ type: 'output_text', text: JSON.stringify(reading), annotations: [] }],
      },
    ],
  })
}
test('Explicit consent, closed tags, quota, no model calls for ordinary lookup, no personal data sent', async (t) => {
  let sends = 0,
    debits = 0
  let captured = ''
  const base = { jurisdiction: 'KR', issue: 'water', specific: 'leak', facts: ['upstairs'] }
  const api = await endpoint(
    t,
    createCaseHandler({
      apiKey: 'fixture',
      quota: async () => ++debits === 1,
      transport: async (_url, init) => {
        sends++
        captured = String(init?.body)
        const data = JSON.parse(JSON.parse(captured).input)
        return response({ choice: '1', quote: data.evidence[0].excerpt.slice(0, 58), check: 'timeline' })
      },
    }),
  )
  assert.deepEqual(
    (await (await api()).json()).collections,
    inventory().map((x) => JSON.parse(JSON.stringify(x))),
  )
  for (const patch of [
    { review: true },
    { review: true, consent: false },
    { jurisdiction: 'US' },
    { jurisdiction: 'CA' },
    { issue: '__proto__' },
    { specific: 'fire' },
    { facts: ['upstairs', 'upstairs'] },
    { note: 'private' },
    { facts: ['private'] },
    { offset: -1 },
  ])
    assert.equal((await api({ ...base, ...patch })).status, 400)
  assert.equal((await api({ ...base, query: 'x'.repeat(2100) })).status, 413)
  assert.equal((await api({ issue: 'lease-end', jurisdiction: 'US-CA' })).status, 200)
  assert.equal((await api({ issue: 'lease-end', jurisdiction: 'KR' })).status, 400)
  const search = (await (await api(base)).json()) as CaseResult
  assert.equal(sends, 0)
  assert.equal(debits, 0)
  assert.equal(search.review, undefined)
  const review = { ...base, review: true, consent: true }
  const result = (await (await api(review)).json()) as CaseResult
  assert.equal(result.review?.id, search.cases[0].id)
  assert.equal(JSON.parse(captured).store, false)
  assert.equal(JSON.parse(captured).model, astraModel)
  assert.doesNotMatch(JSON.parse(captured).input, /https?:\/\/|kr-\d+|image_url|2023가단4254/)
  assert.equal((await api(review)).status, 429)
  assert.equal(sends, 1)
})
test('Safety classification stays separate and grounding depends on explicit jurisdiction rather than language', async (t) => {
  let hazard = 'none'
  let sends = 0
  const call = await endpoint(
    t,
    createDiagnosisHandler({
      apiKey: 'fixture',
      transport: async (_u, init) => {
        sends++
        assert.doesNotMatch(String(init?.body), /2023가단4254|law\.go\.kr|case\.law/)
        return response({ topic: 'leak', area: '욕실', pattern: '미상', hazard })
      },
    }),
    '/api/advice',
  )
  const input = { language: 'en', consent: true, note: '윗집 화장실에서 누수' }
  assert.equal((await (await call(input)).json()).references, undefined)
  assert.equal(
    (await (await call({ ...input, jurisdiction: 'KR' })).json()).references.cases[0].id,
    'kr-242117',
  )
  assert.equal((await call({ ...input, jurisdiction: 'US' })).status, 400)
  hazard = 'electrical'
  const risk = await (await call({ ...input, jurisdiction: 'KR' })).json()
  assert.equal(risk.advice.urgent, true)
  assert.equal(risk.references, undefined)
  assert.equal(sends, 3)
})

test('automatic guide sends only permitted facts, validates quotes, and reuses identical results', async (t) => {
  let calls = 0
  const api = await endpoint(
    t,
    createCaseHandler({
      apiKey: 'fixture',
      quota: async () => true,
      transport: async (_url, init) => {
        const input = JSON.parse(JSON.parse(String(init?.body)).input)
        assert.deepEqual(input.facts, calls === 0 ? [] : ['ceiling'])
        assert.doesNotMatch(JSON.stringify(input), /https?:|image_url|residentRole|메모/)
        calls++
        return response({ choice: '1', quote: input.evidence[0].excerpt.slice(0, 100), check: 'scope' })
      },
    }),
  )
  const base = { guide: 'leak', jurisdiction: 'KR' }
  const generic = { ...base, publicGuide: true }
  for (const patch of [
    { facts: ['ceiling'] },
    { note: '메모' },
    { image: 'raw' },
    { consent: false },
    { review: true },
    { offset: 3 },
    { guide: 'invalid' },
  ])
    assert.equal((await api({ ...generic, ...patch })).status, 400)
  assert.equal((await api({ ...base, facts: ['ceiling'], review: true })).status, 400)
  assert.equal(calls, 0)
  for (const body of [generic, generic, { ...base, review: true, consent: true, facts: ['ceiling'] }]) {
    const res = await api(body)
    assert.equal(res.status, 200)
    const r = await res.json()
    assert.equal(r.review.id, 'kr-242117')
    assert.equal(r.review.check, 'scope')
    assert.ok(r.cases[0].excerpt.includes(r.review.quote))
  }
  assert.equal(calls, 2)
})

test('a verified mention of a sewer is insufficient to justify advice about a blocked drain', async (t) => {
  const api = await endpoint(
    t,
    createCaseHandler({
      apiKey: 'fixture',
      quota: async () => true,
      transport: async (_url, init) => {
        const input = JSON.parse(JSON.parse(String(init?.body)).input)
        return response({ choice: '1', quote: input.evidence[0].excerpt.slice(0, 55), check: 'records' })
      },
    }),
  )
  const res = await api({ jurisdiction: 'KR', guide: 'drain', publicGuide: true })
  assert.equal((await res.json()).review, null)
})

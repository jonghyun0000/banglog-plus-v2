import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import test from 'node:test'
import { Limit, mac, usage } from '../server/store'
import { processWork } from '../server/work'
import type { InsightSummary } from '../src/insightModel'
import {
  canCollect,
  flushInsights,
  resetInsights,
  savedFeedback,
  submitFeedback,
  trackStep,
} from '../src/insights'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'
const pulse = (payload: unknown) => processWork({ action: 'pulse', payload })
const summary = (period = 30) =>
  processWork({ action: 'insights', auth: mac('admin'), payload: period }) as Promise<InsightSummary>
const denied = (status: number) => (err: unknown) => err instanceof Limit && err.status === status

test('only staff can read anonymous totals and only bounded categories are accepted', async () => {
  for (const auth of [undefined, 'wrong', 'beta.' + '1'.repeat(64), { role: 'manager' }]) {
    await assert.rejects(processWork({ action: 'insights', auth }), denied(403))
  }
  await assert.rejects(summary(31))
  const payload = { id: randomUUID(), lang: 'en', step: 'shown' }
  for (const invalid of [
    { url: 'https://example.test/' },
    { brief: 'text' },
    { step: 'private' },
    { id: 'unit' },
    { lang: 'en_US' },
    { feedback: 'ready' },
    { step: 'closed', feedback: 'unbounded' },
  ])
    await assert.rejects(pulse({ ...payload, ...invalid }))
  await assert.rejects(processWork({ action: 'pulse', auth: 'bad', payload }), denied(400))
  assert.equal((await summary()).counts.visit, 0)
})

test('out of order and repeated checkpoints never inflate completion or change first feedback', async (t) => {
  t.mock.method(Date, 'now', () => Date.parse('2027-01-22T07:58:00Z'))
  const id = randomUUID()
  const first = { id, lang: 'en', step: 'start' }
  const last = { ...first, step: 'closed', lang: 'es', feedback: 'timing' }
  await pulse(first)
  await pulse(last)
  await pulse({ ...first, step: 'visit' })
  await pulse(last)
  await assert.rejects(pulse({ ...last, feedback: 'ready' }), denied(409))
  await pulse({ id: randomUUID(), lang: 'vi', step: 'visit' })
  await pulse({ id: randomUUID(), lang: 'en', step: 'inbox' })
  const data = await summary(7)
  assert.deepEqual(data.counts, { visit: 3, shown: 2, start: 2, inbox: 2, assigned: 1, closed: 1 })
  assert.deepEqual(data.responses, { ready: 0, access: 0, timing: 1, spread: 0, other: 0 })
  assert.deepEqual(data.languages, { en: 2, vi: 1 })
  assert.equal(data.from, '2027-01-15')
  assert.equal(data.through, '2027-01-21')
  assert.ok(!JSON.stringify(data).includes(id))
  assert.equal((await usage()).total, 0)
})

test('first Pacific day is retained across midnight, with rolling 30-day visibility', async (t) => {
  let now = Date.parse('2027-03-14T07:59:00Z')
  t.mock.method(Date, 'now', () => now)
  const first = { id: randomUUID(), lang: 'ko', step: 'shown' }
  await pulse(first)
  now += 120_000
  await pulse({ ...first, step: 'assigned' })
  assert.equal((await summary(1)).counts.visit, 0)
  assert.equal((await summary(7)).counts.assigned, 1)
  now += 29 * 86400_000
  assert.equal((await summary()).counts.visit, 0)
})

test('home-only client batches visits, honors privacy controls and remembers one reply per session', async (t) => {
  const previous = new Map<string, PropertyDescriptor | undefined>()
  function assign(key: string, value: unknown) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { configurable: true, value })
  }
  const data = new Map<string, string>()
  let failure: 'read' | 'write' | 'silent' | undefined
  const storage = {
    getItem: (key: string) => {
      if (key === 'banglog.v3.pulse' && failure === 'read') throw new Error('Storage denied')
      return data.get(key) ?? null
    },
    setItem: (key: string, value: string) => {
      if (key === 'banglog.v3.pulse' && failure === 'write') throw new Error('Quota exceeded')
      if (failure !== 'silent') data.set(key, value)
    },
    removeItem: (key: string) => data.delete(key),
  }
  const fakeWindow = Object.assign(new EventTarget(), { crypto })
  const route = { search: '?qa=1', hash: '' }
  const browser = { doNotTrack: '0', globalPrivacyControl: false }
  let now = Date.parse('2027-04-14T12:00:00Z')
  t.mock.method(Date, 'now', () => now)
  assign('window', fakeWindow)
  assign('document', new EventTarget())
  assign('location', route)
  assign('navigator', browser)
  assign('sessionStorage', storage)
  assign('localStorage', storage)
  const calls: Record<string, unknown>[] = []
  assign('fetch', async (url: string, opts: RequestInit) => {
    assert.equal(url, '/api/work')
    assert.equal(opts.referrerPolicy, 'origin')
    assert.equal(opts.credentials, 'omit')
    const request = JSON.parse(String(opts.body))
    calls.push(request.payload)
    return Response.json(await processWork(request))
  })
  try {
    assert.ok(!canCollect())
    route.search = '?demo=manager&qa=0&lang=en&qa=1'
    trackStep('assigned', 'en')
    assert.equal(await submitFeedback('access', 'en'), false)
    assert.equal(data.size, 0)
    assert.equal(calls.length, 0)
    route.search = ''
    route.hash = '#work/private'
    assert.ok(!canCollect())
    route.hash = '#home'
    browser.doNotTrack = '1'
    assert.ok(!canCollect())
    browser.doNotTrack = '0'
    browser.globalPrivacyControl = true
    assert.ok(!canCollect())
    browser.globalPrivacyControl = false
    storage.setItem('banglog.v3.noMetrics', '1')
    trackStep('start', 'en')
    assert.equal(await submitFeedback('access', 'en'), false)
    assert.equal(calls.length, 0)
    storage.removeItem('banglog.v3.noMetrics')
    assert.ok(canCollect())
    trackStep('visit', 'en')
    trackStep('shown', 'en')
    trackStep('inbox', 'en')
    trackStep('closed', 'en')
    assert.ok(await submitFeedback('access', 'en'))
    assert.equal(calls.length, 1)
    assert.deepEqual(Object.keys(calls[0]).sort(), ['feedback', 'id', 'lang', 'step'])
    assert.equal(calls[0].step, 'closed')
    assert.equal(savedFeedback(), 'access')
    assert.equal(await submitFeedback('other', 'ko'), false)
    assert.ok(await submitFeedback('access', 'en'))
    assert.equal(calls.length, 1)
    now += 31 * 60 * 1000
    assert.equal(savedFeedback(), undefined)
    assert.ok(await submitFeedback('ready', 'vi'))
    assert.equal(calls.length, 2)
    assert.notEqual(calls[0].id, calls[1].id)
    resetInsights()
    assert.equal(data.size, 0)
    // A quick navigation leaves home before the batch timer fires.
    trackStep('visit', 'en')
    flushInsights()
    route.hash = '#admin'
    assert.equal(calls[2].step, 'visit')
    trackStep('start', 'en')
    flushInsights()
    assert.equal(calls.length, 3)

    // A browser may expose a Storage object yet refuse to persist the session.
    route.hash = '#home'
    for (const mode of ['write', 'read', 'silent'] as const) {
      resetInsights()
      failure = mode
      trackStep('shown', 'en')
      assert.equal(canCollect(), false, 'preview only when storage fails: ' + mode)
      assert.equal(await submitFeedback('timing', 'en'), false)
      flushInsights()
      assert.equal(calls.length, 3)
      assert.equal(data.size, 0)
    }
    failure = undefined
    resetInsights()
    assert.ok(canCollect())
    trackStep('assigned', 'en')
    storage.setItem('banglog.v3.noMetrics', '1')
    flushInsights()
    assert.equal(await submitFeedback('timing', 'en'), false)
    assert.equal(calls.length, 3)
  } finally {
    resetInsights()
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
})

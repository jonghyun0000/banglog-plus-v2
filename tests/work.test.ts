import { translationSource } from '../src/workModel'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { processWork, partner } from '../server/work'
import { mac, Limit, reserve, usage } from '../server/store'
import { rates, groupAlerts, type Room, type Ticket } from '../src/workModel'
import { phrases } from '../src/workText'
import { langs } from '../src/locale'
delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'
const create = {
  kind: 'leak',
  predicted: 'wallpaper',
  scope: 'visit',
  country: 'US',
  currency: 'USD',
  city: 'San Jose',
  brief: 'Stain',
  trial: false,
  stats: true,
  consent: true,
} as const
const price = { name: 'Sample', scope: 'Inspect', date: '2027-01-01', price: 60 }
const check = { trade: 'leak', cause: 'Moisture', fix: 'Inspection', total: 99 }
const call = async (action: string, auth?: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as Room
const blocked = (status: number) => (err: unknown) => err instanceof Limit && err.status === status
test('all workspace labels have six versions', () => {
  for (const [key, value] of Object.entries(phrases)) {
    const labels = value.split('|')
    assert.equal(labels.length, langs.length, key)
    assert.ok(
      labels.every((v) => v.trim().length > 0),
      key,
    )
  }
})
test('authorized room lifecycle, limited role grants, private bids, stale changes and review', async () => {
  const room = await call('create', undefined, create),
    manager = room.invites!.manager!,
    owner = room.access
  const t1 = room.invites!.tech!,
    t2 = (await call('read', owner)).invites!.tech!
  const admin = { ...owner, role: 'admin', key: mac('admin') }
  await assert.rejects(call('dashboard', 'wrong'), blocked(403))
  await assert.rejects(call('read', { ...manager, role: 'owner' }), blocked(403))
  await assert.rejects(call('create', undefined, { ...create, photo: 'private' }))
  await assert.rejects(call('create', undefined, { ...create, consent: false }))
  await assert.rejects(call('delete', manager, undefined, 1), blocked(403))
  await call('group', manager, 'A', 1)
  await assert.rejects(call('bid', t1, price, 1), blocked(409))
  await call('bid', t1, price, 2)
  await call('message', t1, 'private bid', 3)
  const other = await call('bid', t2, { ...price, price: 55 }, 4)
  assert.equal(other.ticket.bids.length, 1)
  assert.equal(translationSource(other.ticket, -3), price.scope)
  assert.equal(translationSource(other.ticket, -4), undefined)
  assert.equal(translationSource(other.ticket, 0), undefined)
  await assert.rejects(call('translate', t2, { index: -3, lang: 'es', consent: true }, 4), blocked(409))
  assert.equal(other.ticket.messages.length, 0)
  assert.equal(other.ticket.building, undefined)
  assert.equal(other.ticket.predicted, undefined)
  const view = await call('read', owner)
  assert.equal(view.ticket.bids.length, 2)
  await assert.rejects(call('assign', t2, view.ticket.bids[0].id, 5), blocked(403))
  await call('assign', manager, view.ticket.bids[0].id, 5)
  await assert.rejects(call('read', t2), blocked(403))
  await call('visit', t1, check, 6)
  await assert.rejects(call('confirm', t1, true, 7), blocked(403))
  await call('confirm', owner, false, 7)
  await call('visit', t1, check, 8)
  await call('confirm', owner, true, 9)
  await assert.rejects(call('review', owner, true, 10), blocked(403))
  const reviewed = await call('review', admin, true, 10)
  assert.equal(reviewed.ticket.reviewed, true)
  assert.equal(translationSource(reviewed.ticket, -2), 'Moisture\nInspection')
  await call('delete', owner, undefined, 11)
  await assert.rejects(call('read', owner), blocked(403))
})
test('invite rotation and partner revocation, no administrative account shared with partner', async () => {
  const w = await call('create', undefined, { ...create, trial: true })
  assert.equal(w.ticket.stats, false)
  await call('reissue', w.access, undefined, 1)
  await assert.rejects(call('read', w.invites!.manager), blocked(403))
  await assert.rejects(call('read', w.invites!.tech), blocked(403))
  const r = (await processWork({ action: 'apiKey', auth: mac('admin') })) as { key: string }
  assert.ok(await partner(r.key))
  await assert.rejects(call('dashboard', r.key), blocked(403))
  await call('revoke', mac('admin'))
  assert.ok(!(await partner(r.key)))
})
test('price aggregation requires five matching, non-demo, reviewed and opted-in completions', () => {
  const base: Ticket = {
    ...create,
    id: 'test',
    rev: 1,
    epoch: 0,
    messages: [],
    bids: [],
    updated: Date.now(),
    created: Date.now(),
    building: 'A',
    status: 'closed',
    confirmed: true,
    reviewed: true,
  }
  const items = [80, 70, 90, 55, 130].map((total, i) => ({
    ...base,
    id: String(i),
    visit: { ...check, trade: base.kind, total },
    evidence: { paid: total, receipt: total, currency: base.currency, pair: true, at: Date.now() },
  }))
  assert.deepEqual(rates(items, base), { n: 5, mid: 80, low: 70, high: 90 })
  for (const patch of [
    { stats: false },
    { trial: true },
    { reviewed: false },
    { evidence: undefined },
    { evidence: { ...items[0].evidence, receipt: 79 } },
    { confirmed: false },
    { currency: 'KRW' },
    { country: 'CA' },
    { scope: 'room' },
    { city: 'LA' },
  ]) {
    assert.deepEqual(rates([{ ...items[0], ...patch }, ...items.slice(1)], base), { n: 4 })
  }
  assert.equal(groupAlerts(items).length, 0)
  const open = items.map((x) => ({ ...x, status: 'open' as const }))
  assert.equal(groupAlerts(open).length, 1)
  assert.equal(groupAlerts([{ ...open[0], trial: true }, open[1]]).length, 0)
})
test('estimate, diagnosis and translation share the daily limit', async () => {
  process.env.MAX_DAILY_CALLS = '2'
  assert.ok(await reserve('estimate'))
  assert.ok(await reserve('analysis'))
  assert.equal(await reserve('translation'), false)
  assert.equal((await usage()).total, 2)
})

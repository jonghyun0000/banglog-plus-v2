import assert from 'node:assert/strict'
import { test } from 'node:test'
import { randomBytes } from 'node:crypto'
import { processWork } from '../server/work'
import { Limit, mac } from '../server/store'
import { activityMetrics, timeDifference, draftReply, dateLabel } from '../src/serviceActivity'
import { langs } from '../src/locale'
import type { Room } from '../src/workModel'
delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'
const run = async (action: string, auth?: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as Room
const rejected = (e: unknown) => e instanceof Limit && [403, 409].includes(e.status)
const offer = { name: 'Team', price: 125, scope: 'Inspect', date: '2027-01-21' }
const text = 'Request a visit'
const brief = {
  country: 'US',
  currency: 'USD',
  city: 'San Jose',
  brief: 'Leak',
  language: 'es',
  scope: 'visit',
  kind: 'leak',
  trial: false,
  consent: true,
  stats: true,
}

test('a manager sends private multilingual replies and proposes an appointment, the resident can reschedule and accept', async () => {
  const room = await run('create', undefined, brief),
    owner = room.access,
    mgr = room.invites!.manager!,
    tech = room.invites!.tech!
  const admin = { ...mgr, role: 'admin', key: mac('admin') }
  assert.equal(room.ticket.language, 'es')
  await assert.rejects(run('priority', owner, 'urgent', 1), rejected)
  await assert.rejects(run('priority', tech, 'routine', 1), rejected)
  const checked = await run('priority', mgr, 'urgent', 1)
  assert.equal(checked.ticket.priorityReviewed, true)
  const first = await run('respond', mgr, { text: 'Can we arrange access?', clarify: true }, 2)
  assert.equal(first.ticket.clarificationCount, 1)
  assert.ok(first.ticket.firstReplyAt)
  await assert.rejects(run('privateMessage', tech, 'bad', 3), rejected)
  await run('privateMessage', owner, 'I can let you in', 3)
  const bid = await run('bid', tech, offer, 4)
  assert.equal(bid.ticket.messages.length, 0)
  const notice = { bid: bid.ticket.bids[0].id, text, clarify: false, time: '09:45' }
  for (const who of [tech, owner]) await assert.rejects(run('respond', who, notice, 5), rejected)
  await assert.rejects(run('respond', mgr, { ...notice, time: '25:61' }, 5))
  await assert.rejects(run('respond', mgr, { ...notice, bid: 'missing' }, 5), rejected)
  const assigned = await run('respond', mgr, notice, 5)
  assert.equal(assigned.ticket.status, 'assigned')
  assert.equal(assigned.ticket.firstReplyAt, first.ticket.firstReplyAt)
  const seen = await run('read', owner)
  assert.equal(seen.ticket.appointment?.time, '09:45')
  assert.equal(seen.ticket.messages.at(-1)?.text, text)
  const work = await run('read', tech)
  assert.equal(work.ticket.appointment, undefined)
  assert.equal(work.ticket.messages.length, 0)
  await assert.rejects(run('appointment', mgr, 'accepted', 6), rejected)
  await run('appointment', owner, 'change', 6)
  await assert.rejects(run('appointment', owner, 'accepted', 7), rejected)
  await run('respond', admin, { ...notice, date: '2027-01-22', time: '13:15' }, 7)
  await assert.rejects(run('appointment', owner, 'accepted', 7), rejected)
  const confirmed = await run('appointment', owner, 'accepted', 8)
  assert.equal(confirmed.ticket.appointment?.response, 'accepted')
  assert.equal(confirmed.ticket.appointment?.date, '2027-01-22')
  assert.deepEqual((await run('read', tech)).ticket.appointment, confirmed.ticket.appointment)
  await run('visit', tech, { trade: 'leak', cause: 'joint', fix: 'replaced', total: 100 }, 9)
  await run('confirm', owner, true, 10)
  await assert.rejects(run('handling', owner, 5, 11), rejected)
  const unreviewed = await run('handling', mgr, 5, 11)
  assert.equal(activityMetrics([unreviewed.ticket]).timed, 0)
  const reviewed = await run('review', admin, true, 12)
  const w = reviewed.ticket
  const stats = activityMetrics([w, { ...w, stats: false }, { ...w, trial: true }])
  assert.equal(stats.timed, 1)
  assert.equal(stats.eligible, 1)
  assert.equal(stats.replies, 1)
  assert.equal(stats.escalated, 1)
  assert.equal(stats.clarified, 1)
  assert.equal(timeDifference(stats, 3), -2)
  assert.equal(timeDifference(stats, 12), 7)
  assert.equal(timeDifference(stats, 0), undefined)
  assert.equal(timeDifference(activityMetrics([]), 15), undefined)
  assert.equal((await run('read', owner)).ticket.handlingMinutes, undefined)
  assert.equal((await run('read', tech)).ticket.handlingMinutes, undefined)
})
test('all six templates preserve wall-clock time and isolate language', () => {
  for (const lang of langs) {
    const date = dateLabel(offer.date, '09:15', lang)
    const reply = draftReply(lang, 'received', false, { ...offer, time: '09:15' })
    assert.ok(reply.includes(date))
    assert.match(reply, /Team/)
    if (lang !== 'ko') assert.doesNotMatch(reply, /[가-힣]/)
    for (const prompt of ['received', 'access', 'timing', 'spread'] as const) {
      const base = draftReply(lang, prompt, false)
      assert.notEqual(base, draftReply(lang, prompt, true))
      if (lang !== 'ko') assert.doesNotMatch(base, /[가-힣]/)
    }
  }
  assert.match(dateLabel(offer.date, '09:15', 'en'), /Jan 21, 2027.*9:15/)
})

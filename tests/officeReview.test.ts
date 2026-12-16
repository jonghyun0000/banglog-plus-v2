import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { processWork } from '../server/work'
import { mac, Limit } from '../server/store'
import { langs, LocaleContext, makeLocale } from '../src/locale'
import type { Inbox, OfficeListing } from '../src/connection'
import type { Access, Room } from '../src/workModel'
import { OfficeReview, ownerDraft } from '../src/OfficeReview'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.NODE_ENV = 'test'
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
const blocked = (status: number) => (err: unknown) => err instanceof Limit && err.status === status
const invoke = async <T = Room>(action: string, auth?: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as T
const report = { kind: 'leak', brief: 'Do not include this door code', scope: 'visit', consent: true }
const base = { ...report, country: 'US', city: 'San Jose', currency: 'USD', stats: false, trial: false }
const offer = { name: 'Team A', date: '2027-01-20', scope: 'Inspect ceiling', price: 145 }
const work = { trade: 'leak', cause: 'Loose joint', fix: 'Tightened', total: 145 }
const start = async () => {
  const room = await invoke('create', undefined, base)
  const resident = room.access
  const manager = room.invites!.manager!
  const tech = room.invites!.tech!
  let rev = room.ticket.rev
  const save = async (action: string, key: Access, payload: unknown) => {
    const result = await invoke(action, key, payload, rev)
    rev = result.ticket.rev
    return result.ticket
  }
  return { manager, resident, tech, save }
}

test('owner approval holds both dispatch paths and binds the decision to one unchanged bid', async () => {
  const { manager, resident, tech, save } = await start()
  const alt = (await invoke('read', manager)).invites!.tech!
  const id = (await save('bid', tech, offer)).bids[0].id
  const other = (await save('bid', alt, { ...offer, name: 'Team B' })).bids[0].id
  const send = { state: 'pending', bid: id, text: 'Private approval draft' }
  const dispatch = { text: 'Available?', clarify: false, bid: id }
  for (const user of [resident, tech]) await assert.rejects(save('landlord', user, send), blocked(403))
  await assert.rejects(save('landlord', manager, { state: 'approved' }), blocked(409))
  const held = await save('landlord', manager, send)
  assert.equal(held.dispatchHold, true)
  await assert.rejects(save('assign', resident, id), blocked(403))
  await assert.rejects(save('respond', manager, dispatch), blocked(403))
  for (const user of [resident, tech]) {
    const view = (await invoke('read', user)).ticket
    assert.equal(view.officeLog, undefined)
    assert.equal(view.landlord, undefined)
    assert.equal(view.dispatchHold, user === resident ? true : undefined)
  }
  await save('landlord', manager, { state: 'declined' })
  await assert.rejects(save('landlord', manager, { state: 'waived' }), blocked(409))
  await assert.rejects(save('assign', manager, id), blocked(403))
  await save('landlord', manager, send)
  const approved = await save('landlord', manager, { state: 'approved' })
  assert.equal(approved.dispatchBid, id)
  await assert.rejects(save('assign', manager, other), blocked(403))
  await save('bid', tech, { ...offer, price: 190 })
  assert.equal((await invoke('read', manager)).ticket.dispatchHold, true)
  await assert.rejects(save('respond', manager, dispatch), blocked(403))
  await save('landlord', manager, send)
  await save('landlord', manager, { state: 'approved' })
  const assigned = await save('respond', manager, dispatch)
  assert.equal(assigned.status, 'assigned')
  assert.equal(assigned.officeLog?.length, 6)
})

test('internal invoice review preserves visit total, review history and privacy after resolution', async () => {
  const { manager, resident, tech, save } = await start()
  await save('landlord', manager, { state: 'waived' })
  const id = (await save('bid', tech, offer)).bids[0].id
  await save('assign', manager, id)
  const accepted = { state: 'accepted', total: 145 }
  await assert.rejects(save('invoice', manager, accepted), blocked(403))
  await save('visit', tech, work)
  for (const user of [resident, tech]) await assert.rejects(save('invoice', user, accepted), blocked(403))
  await assert.rejects(save('invoice', manager, { ...accepted, total: 163 }), blocked(400))
  await assert.rejects(save('invoice', manager, { state: 'returned', total: 145 }), blocked(400))
  const returned = await save('invoice', manager, { state: 'returned', total: 163, note: 'Check parts' })
  assert.equal(returned.invoice?.quote, 145)
  assert.equal(returned.visit?.total, 145)
  await save('confirm', resident, true)
  const final = await save('invoice', manager, accepted)
  assert.equal(final.status, 'closed')
  assert.equal(final.invoice?.total, 145)
  assert.equal(final.evidence, undefined)
  assert.deepEqual(
    final.officeLog?.map((e) => e.state),
    ['waived', 'returned', 'accepted'],
  )
  for (const user of [resident, tech]) {
    const view = await invoke('read', user)
    assert.equal(view.ticket.invoice, undefined)
    assert.equal(view.ticket.officeLog, undefined)
    assert.equal(JSON.stringify(view).includes('Check parts'), false)
  }
})

test('connected residents cannot self-issue a manager invitation or dispatch on behalf of the office', async () => {
  const office = { building: 'Office', country: 'US', city: 'San Jose' }
  const building = await invoke<OfficeListing>('homeIssue', mac('admin'), { office, unit: '4B' })
  const room = await invoke('homeSend', building.units[0].key, { ...report, request: randomUUID() })
  assert.equal(room.invites?.manager, undefined)
  const tech = room.invites!.tech!
  const id = (await invoke('bid', tech, offer, 1)).ticket.bids[0].id
  await assert.rejects(invoke('assign', room.access, id, 2), blocked(403))
  const manager = (await invoke<Inbox>('homeDesk', building.desk)).requests[0].access
  assert.equal((await invoke('assign', manager, id, 2)).ticket.status, 'assigned')
})

test('six languages generate editable request and review text without raw resident details or role keys', async () => {
  const { manager, tech, save } = await start()
  const id = (await save('bid', tech, offer)).bids[0].id
  const open = await invoke('read', manager)
  await save('assign', manager, id)
  await save('visit', tech, work)
  const finished = await invoke('read', manager)
  for (const lang of langs) {
    for (const room of [open, finished]) {
      const text = ownerDraft(room.ticket, room.ticket.bids[0], lang)
      assert.match(text, /Team A/)
      assert.match(text, /145/)
      assert.ok(!text.includes(report.brief))
      const view = renderToStaticMarkup(
        h(
          LocaleContext.Provider,
          { value: makeLocale(lang, 'US', () => {}) },
          h(OfficeReview, { room, save: () => {}, busy: false }),
        ),
      )
      assert.ok(!view.includes(manager.key))
      assert.ok(!view.includes(report.brief))
      if (lang !== 'ko') assert.doesNotMatch(text + view, /[가-힣]/)
    }
  }
})

test('consent to request a quote does not approve a later cost and each new stage has its own decisions', async () => {
  const { manager, resident, tech, save } = await start()
  await save('plan', manager, ['inspect', 'repair'])
  await save('landlord', manager, { state: 'pending', text: 'May I seek a quote?' })
  await save('landlord', manager, { state: 'approved' })
  const id = (await save('bid', tech, offer)).bids[0].id
  await assert.rejects(save('assign', manager, id), blocked(403))
  await save('landlord', manager, { state: 'pending', text: 'May I approve USD 145?', bid: id })
  await save('landlord', manager, { state: 'approved' })
  await save('assign', manager, id)
  await save('visit', tech, work)
  await save('invoice', manager, { state: 'accepted', total: 145 })
  await save('confirm', resident, true)
  const next = (await invoke('read', manager)).ticket
  assert.equal(next.stage, 1)
  assert.equal(next.landlord, undefined)
  assert.equal(next.invoice, undefined)
  assert.equal(next.dispatchHold, undefined)
  assert.equal(next.dispatchBid, undefined)
  assert.equal(next.officeLog?.length, 5)
  assert.ok(next.officeLog?.every((item) => item.stage === 0))
})

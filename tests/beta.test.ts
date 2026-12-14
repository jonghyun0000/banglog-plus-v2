import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { processWork } from '../server/work'
import { mac, Limit } from '../server/store'
import { parseAccess, parseHomeLink, type OfficeListing, type Inbox } from '../src/connection'
import type { Room, Ticket } from '../src/workModel'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.NODE_ENV = 'test'
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
const staff = mac('admin')
const beta = () => 'beta.' + randomBytes(32).toString('hex')
const call = async <T>(action: string, auth: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as T
const denied = (err: unknown) => err instanceof Limit && err.status === 403
const dashboard = (auth: string) => call<{ tickets: Ticket[] }>('dashboard', auth)

test('passwordless beta sessions are separate from staff and each other', async () => {
  const first = beta(),
    second = beta()
  const desk = await dashboard(first)
  assert.equal(desk.tickets.length, 2)
  assert.ok(desk.tickets.every((w) => w.trial))
  assert.equal('today' in desk, false)
  const item = desk.tickets[0]
  const access = { id: item.id, role: 'admin', key: first }
  const room = await call<Room>('read', access)
  assert.ok(!JSON.stringify(room.invites).includes(first))
  assert.equal((await call<Room>('read', room.invites!.tech)).ticket.id, item.id)
  await call('assign', access, item.bids[0].id, item.rev)
  assert.equal((await dashboard(first)).tickets[0].status, 'assigned')
  assert.equal((await dashboard(second)).tickets[0].status, 'open')
  assert.deepEqual((await dashboard(staff)).tickets, [])
  for (const key of [staff, second, room.invites!.manager!.key]) {
    await assert.rejects(call('read', { ...access, key }), denied)
  }
  for (const action of ['apiKey', 'revoke']) await assert.rejects(call(action, first), denied)
  for (const key of ['', 'beta.', room.invites!.manager!.key]) await assert.rejects(dashboard(key), denied)
})
test('beta QR and repair actions work across devices without granting admin access', async () => {
  const first = beta(),
    second = beta()
  const office = { building: 'Example', city: 'San Jose', country: 'US' }
  const building = await call<OfficeListing>('homeIssue', first, { office, unit: '301' })
  const { key, profile } = building.units[0]
  assert.ok(!JSON.stringify(building).includes(first))
  assert.equal(parseAccess('#desk/' + building.desk)?.key, building.desk)
  assert.equal(parseHomeLink('https://example.org/#connect/' + key, 'https://example.org'), key)
  assert.deepEqual(await call('homeProfile', key), profile)
  for (const auth of [second, staff]) assert.deepEqual(await call('homeList', auth), [])
  for (const auth of [key, building.desk]) {
    await assert.rejects(call('homeList', auth), denied)
    await assert.rejects(dashboard(auth), denied)
  }
  const report = { request: randomUUID(), brief: 'Test drain', scope: 'visit', kind: 'drain', consent: true }
  const room = await call<Room>('homeSend', key, report)
  const manager = (await call<Inbox>('homeDesk', building.desk)).requests[0].access
  assert.equal((await call<Room>('read', manager)).ticket.id, room.ticket.id)
  assert.equal((await dashboard(first)).tickets[0].id, room.ticket.id)
  assert.equal((await dashboard(second)).tickets.length, 2)
  assert.equal((await dashboard(staff)).tickets.length, 0)
  const admin = { id: room.ticket.id, role: 'admin', key: first }
  await call('message', admin, 'Beta message', 1)
  assert.equal((await call<Room>('read', room.access)).ticket.messages[0].text, 'Beta message')
  await call('homeRotate', first, building.id)
  await assert.rejects(call('read', manager), denied)
  await call('homeRevoke', first, profile.id)
  await assert.rejects(call('homeProfile', key), denied)
})

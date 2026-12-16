import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { test } from 'node:test'
import sharp from 'sharp'
import { processWork } from '../server/work'
import { Limit, mac } from '../server/store'
import { activeVisit, canAttach, maxProofPhotos, visitPhoto } from '../src/repairProofModel'
import type { Desk, Room } from '../src/workModel'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'

const run = async (action: string, auth?: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as Room
const code = (status: number) => (e: unknown) => e instanceof Limit && e.status === status
const initial = {
  country: 'US',
  currency: 'USD',
  city: 'San Jose',
  brief: 'Discoloration on ceiling',
  language: 'en',
  scope: 'visit',
  kind: 'leak',
  trial: false,
  consent: true,
  stats: false,
}
const jpeg = async (width = 256) => {
  const file = await sharp({ create: { width, height: 120, channels: 3, background: '#cab8a1' } })
    .withExif({ IFD0: { Artist: 'REMOVE-METADATA' } })
    .jpeg()
    .toBuffer()
  return 'data:image/jpeg;base64,' + Buffer.concat([file, Buffer.from('REMOVE-TRAILER')]).toString('base64')
}
test('repair photos require explicit consent, real thumbnails, room access and a current revision', async () => {
  const { access: resident, invites } = await run('create', undefined, initial)
  const manager = invites!.manager!
  const tech = invites!.tech!
  const photo = await jpeg()
  const before = { visit: 0, side: 'before', photo, consent: true }
  const submit = (payload: unknown) => run('repairProof', resident, payload, 1)
  await assert.rejects(run('repairProof', tech, before, 1), code(403))
  await assert.rejects(run('repairProof', { ...resident, key: 'invalid' }, before, 1), code(403))
  await assert.rejects(submit({ ...before, consent: false }))
  await assert.rejects(submit({ ...before, side: 'after' }), code(409))
  await assert.rejects(submit({ ...before, visit: 1 }), code(409))
  await assert.rejects(submit({ ...before, photo: 'data:image/jpeg;base64,YQ==' }), code(400))
  await assert.rejects(submit({ ...before, photo: await jpeg(513) }), code(400))
  await assert.rejects(submit({ ...before, photo: photo + 'A'.repeat(45000) }))
  await assert.rejects(submit({ ...before, role: 'manager' }))
  const w = (await submit(before)).ticket
  const stored = visitPhoto(w, 0, 'before')!
  assert.equal(stored.role, 'owner')
  const bytes = Buffer.from(stored.photo.split(',')[1], 'base64')
  assert.equal((await sharp(bytes).metadata()).exif, undefined)
  assert.equal(bytes.includes(Buffer.from('REMOVE-TRAILER')), false)
  assert.deepEqual((await run('read', manager)).ticket.repairPhotos, [stored])
  assert.equal((await run('read', tech)).ticket.repairPhotos, undefined)
  const dashboard = (await processWork({ action: 'dashboard', auth: mac('admin') })) as Desk
  assert.ok(dashboard.tickets.every((w) => !w.repairPhotos))
  const remove = { side: 'before', visit: 0, remove: true }
  await assert.rejects(run('repairProof', manager, remove, 2), code(403))
  await assert.rejects(run('repairProof', manager, before, 2), code(409))
  await assert.rejects(submit(remove), code(409))
  assert.equal((await run('repairProof', resident, remove, 2)).ticket.repairPhotos, undefined)
})
test('before and after records belong to one visit and stay separate on a return visit', async () => {
  const { access: resident, invites, ticket } = await run('create', undefined, initial)
  const manager = invites!.manager!
  const tech = invites!.tech!
  const photo = await jpeg()
  const before = { visit: 0, side: 'before', photo, consent: true }
  const after = { ...before, side: 'after' }
  const linked = { ...ticket, photo }
  assert.equal(visitPhoto(linked, 0, 'before')?.photo, photo)
  assert.equal(canAttach(linked, 0, 'before'), false)
  await run('repairProof', resident, before, 1)
  const bid = await run('bid', tech, { name: 'Crew', scope: 'Check', date: '2027-01-20', price: 40 }, 2)
  await run('assign', manager, bid.ticket.bids[0].id, 3)
  await assert.rejects(run('repairProof', resident, after, 4), code(409))
  const report = { trade: 'leak', cause: 'pipe', fix: 'pipe replaced', total: 40 }
  await run('visit', tech, report, 4)
  await run('repairProof', manager, after, 5)
  const w = (await run('confirm', resident, false, 6)).ticket
  assert.equal(activeVisit(w), 1)
  assert.equal(visitPhoto(w, 0, 'after')?.role, 'manager')
  assert.equal(visitPhoto(w, 1, 'after'), undefined)
  assert.equal(canAttach(w, 1, 'before'), true)
  assert.equal(canAttach(w, 1, 'after'), false)
  assert.equal(visitPhoto({ ...w, photo }, 1, 'before'), undefined)
  await run('repairProof', manager, { ...before, visit: 1 }, 7)
  await run('visit', tech, report, 8)
  await run('confirm', resident, true, 9)
  const last = (await run('repairProof', resident, { ...after, visit: 1 }, 10)).ticket
  assert.equal(last.repairPhotos?.length, 4)
  assert.equal(last.status, 'closed')
  assert.equal(visitPhoto(last, 1, 'after')?.role, 'owner')
  assert.equal((await run('read', tech)).ticket.repairPhotos, undefined)
  const full = { ...ticket, repairPhotos: Array(maxProofPhotos).fill(visitPhoto(last, 1, 'after')) }
  assert.equal(canAttach(full, 0, 'before'), false)
})

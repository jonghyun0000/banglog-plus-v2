import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { processWork } from '../server/work'
import { mac } from '../server/store'
import { type OfficeListing, type Inbox } from '../src/connection'
import { LocaleContext, makeLocale, langs } from '../src/locale'
import { Receipt, suggestedPriority } from '../src/Receipt'
import { watchOffice } from '../src/officeRefresh'
import { entry } from '../src/state'
import type { Desk, Room } from '../src/workModel'

delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.NODE_ENV = 'test'
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
const admin = mac('admin')
const api = async <T>(action: string, auth: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as T

const building = { office: { country: 'US', city: 'San Jose', building: 'Test Court' }, unit: '4B' }
const submit = { scope: 'visit', brief: 'Ceiling leak', kind: 'leak', language: 'es', consent: true }
async function jpeg(width = 120) {
  const bytes = await sharp({ create: { width, height: 180, channels: 3, background: '#aabbcc' } })
    .withMetadata()
    .jpeg()
    .toBuffer()
  return 'data:image/jpeg;base64,' + bytes.toString('base64')
}

test('an optional QR photo requires explicit consent, gets re-encoded, and stays out of contractor and list views', async () => {
  const listing = await api<OfficeListing>('homeIssue', admin, building)
  const key = listing.units[0].key
  const photo = await jpeg()
  for (const invalid of [
    { photo },
    { photoConsent: true },
    { photo, photoConsent: false },
    { photo, photoConsent: true, unit: '8A' },
    { photo: 'data:image/jpeg;base64,AAAA', photoConsent: true },
    { photo: await jpeg(520), photoConsent: true },
    { photo: 'data:image/jpeg;base64,' + 'A'.repeat(45000), photoConsent: true },
    { language: 'other' },
    { priority: 'none' },
  ])
    await assert.rejects(api('homeSend', key, { request: randomUUID(), ...submit, ...invalid }))

  const payload = { request: randomUUID(), ...submit, priority: 'urgent', photo, photoConsent: true }
  const owner = await api<Room>('homeSend', key, payload)
  assert.ok(owner.ticket.photo && owner.ticket.photo.length <= 45000)
  assert.notEqual(owner.ticket.photo, photo)
  const metadata = await sharp(Buffer.from(owner.ticket.photo.split(',')[1], 'base64')).metadata()
  assert.equal(metadata.exif, undefined)
  assert.equal(metadata.width, 120)
  assert.equal(metadata.height, 180)
  assert.equal((await api<Room>('homeSend', key, payload)).ticket.id, owner.ticket.id)
  const tech = await api<Room>('read', owner.invites?.tech)
  assert.equal(tech.ticket.unit, undefined)
  assert.equal(tech.ticket.photo, undefined)
  assert.equal(tech.ticket.language, undefined)
  assert.equal(tech.ticket.building, undefined)
  const routine = await api<Room>('homeSend', key, { ...submit, request: randomUUID(), priority: 'routine' })
  assert.equal(routine.ticket.photo, undefined)
  const desk = await api<Inbox>('homeDesk', listing.desk)
  assert.deepEqual(
    desk.requests.map((x) => [x.unit, x.priority, x.hasPhoto]),
    [
      ['4B', 'urgent', true],
      ['4B', 'routine', false],
    ],
  )
  assert.doesNotMatch(JSON.stringify(desk), /data:image/)
  const dashboard = await api<Desk>('dashboard', admin)
  assert.equal(dashboard.tickets.find((w) => w.id === owner.ticket.id)?.photo, undefined)
  const manager = await api<Room>('read', desk.requests[0].access)
  assert.equal(manager.ticket.unit, '4B')
  assert.equal(manager.ticket.language, 'es')
  assert.equal(manager.ticket.photo, owner.ticket.photo)
  for (const lang of langs) {
    const receipt = renderToStaticMarkup(
      h(
        LocaleContext.Provider,
        { value: makeLocale(lang, 'US', () => {}) },
        h(Receipt, { ticket: manager.ticket }),
      ),
    )
    assert.match(receipt, /Test Court · 4B/)
    if (lang !== 'ko') assert.doesNotMatch(receipt, /[가-힣]/)
  }
  await api('delete', owner.access, undefined, owner.ticket.rev)
  await assert.rejects(api('read', desk.requests[0].access))
  assert.deepEqual(
    (await api<Inbox>('homeDesk', listing.desk)).requests.map((x) => x.priority),
    ['routine'],
  )
})

test('priority defaults are suggested only from known symptoms', () => {
  const leak = entry('leak', 'manual')
  assert.equal(suggestedPriority(leak), 'check')
  assert.equal(suggestedPriority({ ...leak, answer: 0 }), 'routine')
  assert.equal(suggestedPriority({ ...leak, answer: 1 }), 'urgent')
  assert.equal(suggestedPriority({ ...entry('drain', 'manual'), answer: 1 }), 'urgent')
})

test('visible office polling never overlaps and resumes after a tab becomes visible', async (t) => {
  const doc = Object.assign(new EventTarget(), { hidden: false }),
    win = new EventTarget()
  const props = ['window', 'document'].map(
    (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  )
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true })
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  try {
    let count = 0,
      release = () => {}
    const monitor = watchOffice(
      () =>
        new Promise<void>((resolve) => {
          count++
          release = resolve
        }),
      true,
    )
    assert.equal(count, 1)
    win.dispatchEvent(new Event('focus'))
    await monitor.load()
    assert.equal(count, 1)
    release()
    await Promise.resolve()
    t.mock.timers.tick(20000)
    assert.equal(count, 2)
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    release()
    await Promise.resolve()
    t.mock.timers.tick(60000)
    assert.equal(count, 2)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    assert.equal(count, 3)
    monitor.close()
    release()
    await Promise.resolve()
    t.mock.timers.tick(60000)
    win.dispatchEvent(new Event('focus'))
    assert.equal(count, 3)
  } finally {
    for (const [name, descriptor] of props) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    }
  }
})

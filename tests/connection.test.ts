import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ConnectionAdmin, HouseConnection, OfficeRequest } from '../src/Connection.tsx'
import { connectionStorageKey } from '../src/connection'
import { langs, LocaleContext, makeLocale, type Lang } from '../src/locale'
import { entry, example, type Entry } from '../src/state'
import { processWork } from '../server/work'
import { mac, Limit } from '../server/store'
import { localReceipt, parseAccess, parseHomeLink, type Inbox, type OfficeListing } from '../src/connection'
import type { Room } from '../src/workModel'
delete process.env.VERCEL
delete process.env.BLOB_READ_WRITE_TOKEN
process.env.BANGLOG_SECRET = randomBytes(32).toString('hex')
process.env.NODE_ENV = 'test'
const admin = mac('admin')
const api = async <T>(action: string, auth: unknown, payload?: unknown, rev?: number) =>
  (await processWork({ action, auth, payload, rev })) as T
const blocked = (status: number) => (err: unknown) => err instanceof Limit && err.status === status
const profile = {
  office: { country: 'KR', city: 'Sample city', building: 'Building A' },
  unit: 'Unit 301',
  room: 'Living room',
  asset: 'Wall',
  code: 'W3',
  kind: 'wallpaper',
}
const send = { request: randomUUID(), brief: 'A ceiling stain', scope: 'visit', kind: 'leak', consent: true }
test('only admins may create or disable building QR profiles; no cross-unit profile or linked records in response', async () => {
  await assert.rejects(api('homeIssue', 'invalid', profile), blocked(403))
  await assert.rejects(api('homeIssue', admin, { ...profile, office: { ...profile.office, country: 'XX' } }))
  const first = await api<OfficeListing>('homeIssue', admin, profile)
  const link = first.units[0]
  assert.equal(link.profile.unit, profile.unit)
  assert.equal(link.profile.kind, profile.kind)
  assert.notEqual(link.key, first.desk)
  const other = await api<OfficeListing>('homeIssue', admin, { office: first.id, unit: 'Unit 302' })
  assert.equal(other.units.length, 2)
  await assert.rejects(api('homeIssue', admin, { office: first.id, unit: profile.unit }), blocked(409))
  assert.deepEqual(await api('homeProfile', link.key), link.profile)
  await assert.rejects(api('homeDesk', link.key), blocked(403))
  await assert.rejects(api('homeList', link.key), blocked(403))
  await assert.rejects(api('homeProfile', first.desk), blocked(403))
  await assert.rejects(api('homeRevoke', link.key, link.profile.id), blocked(403))
  await api('homeRevoke', admin, link.profile.id)
  await assert.rejects(api('homeProfile', link.key), blocked(403))
  await assert.rejects(api('homeSend', link.key, send), blocked(403))
  assert.equal(
    (await api<OfficeListing[]>('homeList', admin)).find((o) => o.id === first.id)?.units.length,
    1,
  )
})
test('office requests are consented, idempotent and scoped to the issuing office even with identical building names', async () => {
  const first = await api<OfficeListing>('homeIssue', admin, profile)
  const other = await api<OfficeListing>('homeIssue', admin, profile)
  const { key } = first.units[0]
  await assert.rejects(api('homeSend', key, { ...send, consent: false }))
  await assert.rejects(api('homeSend', key, { ...send, officeId: other.id }))
  await assert.rejects(api('homeSend', key, { ...send, image: 'private' }))
  const room = await api<Room>('homeSend', key, { ...send, predicted: 'wallpaper', model: 'test' })
  const repeat = await api<Room>('homeSend', key, send)
  assert.deepEqual(repeat.access, room.access)
  assert.equal(room.ticket.stats, false)
  assert.equal(room.ticket.predicted, undefined)
  assert.equal(room.ticket.model, undefined)
  assert.equal(room.ticket.currency, 'KRW')
  assert.equal(room.ticket.building, first.building)
  assert.equal(room.ticket.officeId, first.id)
  assert.equal(JSON.stringify(room.ticket).includes(profile.unit), false)
  const tech = await api<Room>('read', room.invites?.tech)
  assert.equal(tech.ticket.officeId, undefined)
  assert.equal(tech.ticket.building, undefined)
  const inbox = await api<Inbox>('homeDesk', first.desk)
  const request = inbox.requests[0]
  assert.equal(inbox.requests.length, 1)
  assert.equal(request.access.role, 'manager')
  assert.equal(request.unit, profile.unit)
  assert.equal(request.access.id, room.access.id)
  assert.equal((await api<Inbox>('homeDesk', other.desk)).requests.length, 0)
  await assert.rejects(api('group', request.access, 'Other building', 1), blocked(403))
  const rotated = await api<OfficeListing>('homeRotate', admin, first.id)
  assert.notEqual(first.desk, rotated.desk)
  await assert.rejects(api('homeDesk', first.desk), blocked(403))
  await assert.rejects(api('read', request.access), blocked(403))
  const fresh = (await api<Inbox>('homeDesk', rotated.desk)).requests[0].access
  assert.equal((await api<Room>('read', fresh)).ticket.id, room.ticket.id)
  await api('delete', room.access, undefined, 2)
  assert.equal((await api<Inbox>('homeDesk', rotated.desk)).requests.length, 0)
})
test('QR paste accepts only same-origin resident URLs and local receipts contain an owner link for that report', () => {
  const key = mac('test-only'),
    origin = 'https://example.org'
  const url = origin + '/#connect/' + key
  assert.equal(parseHomeLink(url, origin), key)
  for (const malformed of [
    url.replace(origin, 'https://other.example'),
    url.replace('connect', 'desk'),
    url.replace('/#', '/?key=a#'),
    'bad',
    url + '-',
  ]) {
    assert.equal(parseHomeLink(malformed, origin), undefined)
  }
  assert.deepEqual(parseAccess('#desk/' + key), { manager: true, key })
  assert.deepEqual(parseAccess('#connect/' + key), { manager: false, key })
  assert.equal(parseAccess('#work/' + key), null)
  const access = { role: 'owner', id: randomUUID(), key }
  const raw = JSON.stringify([{ entryId: 'a', office: 'unit-id', access }])
  assert.deepEqual(localReceipt(raw, 'a'), access)
  assert.equal(localReceipt(raw, 'b'), undefined)
  assert.equal(localReceipt('bad-json', 'a'), undefined)
})

test('linked residents can consent to a scoped text report without exposing raw notes or keys in six languages', () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const residentKey = mac('test-resident')
  const active = { profile: { ...profile.office, id: randomUUID(), unit: profile.unit }, key: residentKey }
  const e: Entry = { ...entry('leak', 'manual', 'PRIVATE-NOTE'), image: 'PRIVATE-IMAGE', answer: 0 }
  const markup = (item: Entry, lang: Lang) =>
    renderToStaticMarkup(
      h(LocaleContext.Provider, { value: makeLocale(lang, 'KR', () => {}) }, h(OfficeRequest, { e: item })),
    )
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } })
    assert.equal(markup(e, 'ko'), '')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => (key === connectionStorageKey ? JSON.stringify(active) : null),
      },
    })
    for (const lang of langs) {
      const text = markup(e, lang)
      assert.match(text, /officeRequest/)
      assert.match(text, /Unit 301/)
      assert.doesNotMatch(text, /PRIVATE-NOTE|PRIVATE-IMAGE|checked=""/)
      assert.equal(text.includes(residentKey), false)
      const admin = renderToStaticMarkup(
        h(
          LocaleContext.Provider,
          { value: makeLocale(lang, 'KR', () => {}) },
          h(ConnectionAdmin, { code: 'SECRET-CODE' }),
          h(HouseConnection),
        ),
      )
      assert.doesNotMatch(admin, /SECRET-CODE/)
      if (lang !== 'ko') assert.doesNotMatch(text + admin, /[가-힣]/)
      assert.equal(markup(example('leak'), lang), '')
      assert.equal(markup({ ...e, answer: 2 }, lang), '')
      assert.equal(markup({ ...e, done: true }, lang), '')
    }
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

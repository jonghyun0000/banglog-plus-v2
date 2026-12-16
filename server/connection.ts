import { intakeSchema } from './intake.js'
import { verifiedPrediction } from './prediction.js'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import sharp from 'sharp'
import { currencyFor } from '../src/countries.js'
import type { Office, Profile, Inbox, OfficeListing } from '../src/connection.js'
import { officeTask, type Access, type Role, type Ticket } from '../src/workModel.js'
import type { Workspace } from './workspace.js'
import { equals, mac, Limit, reserve } from './store.js'

// All mutations use the same encrypted, revision-checked snapshot as work tickets.
// Unit labels come from the authenticated QR profile, never the report body.
type Property = Office & { deskEpoch: number }
type Unit = Omit<Profile, 'building' | 'country' | 'city'> & { officeId: string }
type Receipt = { officeId: string; unit: string; ticketId: string; signature: string }
type Data = { tickets: Ticket[]; properties?: Property[]; units?: Unit[]; receipts?: Receipt[] }
type Hooks = {
  space: Workspace
  invite: (w: Ticket, role: Role) => Access
  view: (w: Ticket, a: Access) => unknown
}
const kind = z.enum([
  'wallpaper',
  'leak',
  'drain',
  'moisture',
  'floor',
  'tile',
  'silicone',
  'fixture',
  'heating',
  'electric',
  'window',
  'pest',
  'unknown',
])
const label = (length: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(length)
    .regex(/^[^\p{Cc}\u202a-\u202e\u2066-\u2069]+$/u)
const property = z
  .object({
    building: label(28),
    city: label(42),
    country: label(2).refine((c) => !!currencyFor(c)),
  })
  .strict()
const issue = z
  .object({
    office: z.union([z.uuid(), property]),
    unit: label(30),
    room: label(40).optional(),
    asset: label(80).optional(),
    code: label(80).optional(),
    kind: kind.optional(),
  })
  .strict()
const report = z
  .object({
    request: z.uuid(),
    intake: intakeSchema.optional(),
    consent: z.literal(true),
    brief: z
      .string()
      .trim()
      .min(1)
      .max(1000)
      .regex(/^[^\u202a-\u202e\u2066-\u2069]+$/),
    kind,
    predicted: kind.optional(),
    model: label(96).optional(),
    prediction: z.string().max(128).optional(),
    scope: z.enum(['patch', 'wall', 'room', 'visit']),
    stats: z.boolean().default(false),
    priority: z.enum(['urgent', 'routine', 'check']).optional(),
    language: z.enum(['en', 'ko', 'es', 'zh', 'vi', 'ja']).optional(),
    photoConsent: z.literal(true).optional(),
    photo: z
      .string()
      .max(45000)
      .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/)
      .optional(),
  })
  .strict()
// Only persist a freshly encoded preview. Drop EXIF, embedded thumbnails and appended bytes.
export async function cleanPhoto(src: string) {
  try {
    const bytes = Buffer.from(src.slice('data:image/jpeg;base64,'.length), 'base64')
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Limit(400)
    const image = sharp(bytes, { limitInputPixels: 512 * 512, failOn: 'warning' })
    const info = await image.metadata()
    if (info.format !== 'jpeg' || info.width > 512 || info.height > 512) throw new Limit(400)
    for (const size of [480, 320, 200]) {
      const buf = await image
        .clone()
        .rotate()
        .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 73 })
        .toBuffer()
      const preview = 'data:image/jpeg;base64,' + buf.toString('base64')
      if (preview.length <= 45000) return preview
    }
  } catch {
    throw new Limit(400)
  }
  throw new Limit(400)
}

const deskKey = (o: Property) => mac('desk/' + o.id + '/' + o.deskEpoch)
const unitKey = (u: Unit) => mac('unit/' + u.id)
const empty = (): Data => ({ tickets: [] })
function info(o: Property): Office {
  return { id: o.id, building: o.building, city: o.city, country: o.country }
}
function profile(o: Property, u: Unit): Profile {
  return {
    building: o.building,
    country: o.country,
    city: o.city,
    id: u.id,
    unit: u.unit,
    room: u.room,
    asset: u.asset,
    kind: u.kind,
    code: u.code,
  }
}
function listing(o: Property, units: Unit[], suffix: string): OfficeListing {
  return {
    ...info(o),
    desk: deskKey(o) + suffix,
    units: units
      .filter((u) => u.officeId === o.id)
      .map((u) => ({ profile: profile(o, u), key: unitKey(u) + suffix })),
  }
}
function resolveUnit(d: Data, key: string) {
  const unit = d.units?.find((u) => equals(key, unitKey(u)))
  const office = unit && d.properties?.find((o) => o.id === unit.officeId)
  if (!unit || !office) throw new Limit(403)
  return { unit, office }
}
function active(d: Data) {
  d.tickets = d.tickets.filter((w) => Date.now() - w.updated < 90 * 86_400_000)
  const retained = new Set(d.tickets.map((t) => t.id))
  d.receipts = (d.receipts ?? []).filter((x) => retained.has(x.ticketId))
  return d.receipts
}
export async function processConnection(action: string, auth: unknown, payload: unknown, hooks: Hooks) {
  const { space } = hooks
  if (['homeIssue', 'homeList', 'homeRevoke', 'homeRotate'].includes(action)) {
    space.admin(auth)
    return space.store(empty, action !== 'homeList', (d) => {
      const properties = (d.properties ??= []),
        units = (d.units ??= [])
      if (action === 'homeIssue') {
        const { office: source, ...preset } = issue.parse(payload)
        if (units.length >= (space.beta ? 20 : 2000)) throw new Limit(429)
        let office: Property
        if (typeof source === 'string') {
          const existing = properties.find((x) => x.id === source)
          if (!existing) throw new Limit(404)
          office = existing
        } else {
          if (properties.length >= (space.beta ? 10 : 350)) throw new Limit(429)
          office = { ...source, id: randomUUID(), deskEpoch: 0 }
          properties.unshift(office)
        }
        if (units.some((u) => u.officeId === office.id && u.unit.toLowerCase() === preset.unit.toLowerCase()))
          throw new Limit(409)
        units.unshift({ ...preset, id: randomUUID(), officeId: office.id })
        return listing(office, units, space.suffix)
      }
      if (action === 'homeRevoke') {
        const id = z.uuid().parse(payload)
        d.units = units.filter((u) => u.id !== id)
        return { revoked: true }
      }
      if (action === 'homeRotate') {
        const id = z.uuid().parse(payload)
        const office = properties.find((o) => o.id === id)
        if (!office) throw new Limit(404)
        office.deskEpoch++
        for (const w of d.tickets)
          if (w.officeId === office.id) {
            w.managerEpoch = (w.managerEpoch ?? 0) + 1
            w.rev++
          }
        return listing(office, units, space.suffix)
      }
      return properties.map((o) => listing(o, units, space.suffix))
    })
  }
  if (typeof auth !== 'string') throw new Limit(403)
  const secret = auth.slice(0, auth.length - space.suffix.length)
  if (!/^[\w-]{43}$/.test(secret)) throw new Limit(403)
  if (action === 'homeProfile') {
    return space.store(empty, false, (d) => {
      const { office, unit } = resolveUnit(d, secret)
      return profile(office, unit)
    })
  }
  if (action === 'homeDesk') {
    return space.store(empty, false, (d) => {
      const office = d.properties?.find((o) => equals(secret, deskKey(o)))
      if (!office) throw new Limit(403)
      const requests: Inbox['requests'] = []
      const retained = new Map(
        active(d)
          .filter((r) => r.officeId === office.id)
          .map((r) => [r.ticketId, r]),
      )
      for (const w of d.tickets) {
        const receipt = retained.get(w.id)
        if (w.officeId !== office.id || !receipt) continue
        requests.push({
          unit: receipt.unit,
          created: w.created,
          kind: w.kind,
          status: w.status,
          priority: w.priority ?? 'check',
          task: officeTask(w),
          hasPhoto: !!w.photo || !!w.repairPhotos?.length,
          access: hooks.invite(w, 'manager'),
        })
      }
      const rank = (r: Inbox['requests'][number]) =>
        r.status === 'closed'
          ? r.task
            ? 3
            : 4
          : r.priority === 'urgent'
            ? 0
            : r.priority === 'routine'
              ? 2
              : 1
      requests.sort((a, b) => rank(a) - rank(b) || b.created - a.created)
      return { office: info(office), requests }
    })
  }
  if (action !== 'homeSend') throw new Limit(400)
  const { request, consent, prediction, photoConsent, photo, ...data } = report.parse(payload)
  if (!!photo !== !!photoConsent) throw new Limit(400)
  if (!data.stats) {
    delete data.predicted
    delete data.model
  }
  const signature = mac('request/' + auth + '/' + request)
  const previous = (d: Data) => {
    const { unit, office } = resolveUnit(d, secret)
    const receipts = active(d)
    const receipt = receipts.find((x) => equals(x.signature, signature))
    const ticket = receipt && d.tickets.find((w) => w.id === receipt.ticketId && w.officeId === office.id)
    return { unit, office, ticket, receipts }
  }
  // Check authorization and retries before charging a creation quota. Recheck
  // both inside the write in case two requests or revocation raced.
  const previousRoom = await space.store(empty, false, (d) => {
    const { ticket } = previous(d)
    return ticket && hooks.view(ticket, hooks.invite(ticket, 'owner'))
  })
  if (previousRoom) return previousRoom
  const preview = photo ? await cleanPhoto(photo) : undefined
  if (!consent || (!space.beta && !(await reserve('work')))) throw new Limit(429)
  return space.store(empty, true, (d) => {
    const { unit, office, ticket, receipts } = previous(d)
    if (ticket) return hooks.view(ticket, hooks.invite(ticket, 'owner'))
    if (d.tickets.length >= (space.beta ? 12 : 350)) throw new Limit(429)
    const now = Date.now()
    const w: Ticket = {
      ...data,
      predictionId: verifiedPrediction(data, prediction),
      id: randomUUID(),
      officeId: office.id,
      building: office.building,
      unit: unit.unit,
      ...(preview ? { photo: preview } : {}),
      city: office.city,
      country: office.country,
      currency: currencyFor(office.country),
      created: now,
      updated: now,
      trial: false,
      rev: 1,
      epoch: 0,
      status: 'open',
      bids: [],
      messages: [],
    }
    d.tickets.unshift(w)
    receipts.push({ officeId: office.id, unit: unit.unit, ticketId: w.id, signature })
    return hooks.view(w, hooks.invite(w, 'owner'))
  })
}

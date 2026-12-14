import { get, put } from '@vercel/blob'
import { randomBytes, createCipheriv, createDecipheriv, createHmac, timingSafeEqual } from 'node:crypto'
export class Limit extends Error {
  constructor(public status: number) {
    super('request rejected')
  }
}
export const secret = () => process.env.BANGLOG_SECRET?.trim() || ''
export function mac(label: string) {
  if (secret().length < 32) throw new Limit(503)
  return createHmac('sha256', secret()).update(label).digest('base64url')
}
export function equals(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b)
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y)
}
function seal(data: unknown) {
  const iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', Buffer.from(mac('data-v1'), 'base64url'), iv)
  const enc = Buffer.concat([c.update(JSON.stringify(data), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), enc])
}
function unseal(buf: Buffer) {
  const c = createDecipheriv('aes-256-gcm', Buffer.from(mac('data-v1'), 'base64url'), buf.subarray(0, 12))
  c.setAuthTag(buf.subarray(12, 28))
  return JSON.parse(Buffer.concat([c.update(buf.subarray(28)), c.final()]).toString())
}
const memory = new Map<string, { buf: Buffer; etag: string }>()
function cloud() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Limit(503)
  return false
}
// A private, encrypted, revision-checked snapshot for a small pilot. Only explicitly shared, sanitized thumbnails are permitted.
export async function state<T, R>(
  name: string,
  initial: () => T,
  write: boolean,
  fn: (d: T) => R,
): Promise<R> {
  if (secret().length < 32) throw new Limit(503)
  const path = 'banglog/v1/' + name + '.bin',
    remote = cloud()
  for (let trial = 0; trial < 4; trial++) {
    let data: T, etag: string | undefined
    if (remote) {
      const row = await get(path, { access: 'private', useCache: false })
      if (row?.statusCode === 304) throw new Limit(503)
      etag = row?.blob.etag
      data = row ? unseal(Buffer.from(await new Response(row.stream).arrayBuffer())) : initial()
    } else {
      const row = memory.get(path)
      etag = row?.etag
      data = row ? unseal(row.buf) : initial()
    }
    const result = fn(data)
    if (!write) return result
    const buf = seal(data)
    if (!remote) {
      memory.set(path, { buf, etag: randomBytes(8).toString('hex') })
      return result
    }
    try {
      await put(path, buf, {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ifMatch: etag,
        contentType: 'application/octet-stream',
        cacheControlMaxAge: 60,
      })
      return result
    } catch (err) {
      const error = err as Error
      if (
        !/precondition|already exists|etag|conflict|conditionfailed/i.test(error.name + ' ' + error.message)
      )
        throw new Limit(503)
    }
  }
  throw new Limit(409)
}
export const day = () => Math.floor((Date.now() + 32400000) / 86400000)
type Counts = { date: number; total: number; estimates: number; work: number }
const blank = (): Counts => ({ date: day(), total: 0, estimates: 0, work: 0 })
export const daily = () => Math.max(1, Math.min(500, Math.floor(Number(process.env.MAX_DAILY_CALLS) || 30)))
export async function usage() {
  return state('quota', blank, false, (d) => (d.date === day() ? d : blank()))
}
export async function reserve(type: 'analysis' | 'estimate' | 'work' | 'translation' | 'places') {
  if (!secret() && !process.env.VERCEL) return true
  return state('quota', blank, true, (d) => {
    if (d.date !== day()) Object.assign(d, blank())
    if (type === 'work') {
      if (d.work >= 80) throw new Limit(429)
      d.work++
    } else {
      if (d.total >= daily()) throw new Limit(429)
      d.total++
      if (type === 'estimate') d.estimates++
    }
    return true
  }).catch(() => false)
}

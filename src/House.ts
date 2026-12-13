import { roomName } from './roomNames'
import { connectedHome, type Profile } from './connection'
import type { Kind } from './guide'
import type { Entry } from './state'

export type HomeInfo = {
  nickname: string
  type: string
  year: string
  rooms: string
  contact: string
  plan?: string
}
export type Asset = {
  id: string
  kind: Kind
  name: string
  room: string
  code: string
  provider: string
  purchased?: string
  warranty: string
  task: string
  next: string
  every: number
  last?: string
  record?: string
}
export type Snapshot = { day: string; notes: string; photo?: string }
export type Comparison = {
  id: string
  room: string
  before: Snapshot
  after: Snapshot
  finding: 'unknown' | 'same' | 'changed'
  record: string
}
export type House = { rev: number; info: HomeInfo; assets: Asset[]; moves: Comparison[] }
export const emptyInfo: HomeInfo = { nickname: '', type: '', year: '', rooms: '', contact: '' }
export const emptyHouse: House = { rev: 0, info: emptyInfo, assets: [], moves: [] }
export function newAsset(e?: Entry): Asset {
  return {
    id: crypto.randomUUID(),
    kind: e?.kind || 'unknown',
    name: '',
    room: e?.room || '',
    code: e?.actualCode || '',
    provider: '',
    warranty: '',
    task: '',
    next: '',
    every: 0,
    record: e?.id || '',
  }
}

export function localDay(date = new Date()) {
  return [
    date.getFullYear().toString().padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
export function daysLeft(day: string, today = localDay()) {
  return Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86_400_000)
}
export function advanceDay(day: string, months: number) {
  const date = new Date(day + 'T00:00:00Z')
  const d = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const end = new Date(date)
  end.setUTCMonth(date.getUTCMonth() + 1, 0)
  date.setUTCDate(Math.min(d, end.getUTCDate()))
  return date.toISOString().slice(0, 10)
}
export function finishTask(asset: Asset, today = localDay()) {
  return { ...asset, last: today, next: asset.every ? advanceDay(today, asset.every) : '' }
}
export type Milestone = { asset: Asset; type: 'warranty' | 'check'; day: string }
export function milestones(assets: Asset[]) {
  const items: Milestone[] = []
  for (const asset of assets) {
    if (asset.next) items.push({ asset, type: 'check', day: asset.next })
    if (asset.warranty) items.push({ asset, type: 'warranty', day: asset.warranty })
  }
  return items.sort((a, b) => a.day.localeCompare(b.day))
}
export function genuine(e: Entry) {
  return e.source !== 'example' && !e.run?.sample
}
export function matchingRepairs(history: Entry[], e: Entry) {
  return history.filter(
    (r) =>
      r.id !== e.id &&
      r.done &&
      genuine(r) &&
      r.kind === e.kind &&
      r.created < e.created &&
      sameArea(r.room, e.room),
  )
}
function sameArea(a?: string, b?: string) {
  return !a?.trim() || !b?.trim() || roomName(a, 'ko').toLowerCase() === roomName(b, 'ko').toLowerCase()
}
export function relatedAssets(assets: Asset[], e: Entry) {
  return assets.filter(
    (a) => a.record === e.id || (e.kind !== 'unknown' && a.kind === e.kind && sameArea(e.room, a.room)),
  )
}
export function reoccurs(history: Entry[], first: Entry) {
  return (
    !!first.done &&
    Boolean(first.room?.trim()) &&
    history.some(
      (r) =>
        r.id !== first.id &&
        genuine(r) &&
        !!r.room?.trim() &&
        sameArea(r.room, first.room) &&
        r.kind === first.kind &&
        r.created > first.created,
    )
  )
}
// Calendar files include only the label, date and chosen reminder. Escape user content
// and fold long UTF-8 lines according to iCalendar octet limits.
function icalLine(s: string) {
  let line = '',
    count = 0
  const enc = new TextEncoder()
  for (const ch of s) {
    const n = enc.encode(ch).length
    if (count + n > 75) {
      line += '\r\n '
      count = 1
    }
    count += n
    line += ch
  }
  return line
}
export function calendarEvent(m: Milestone, label: string, now = new Date()) {
  const text = label.replace(/\p{Cc}/gu, ' ').replace(/[\\;,]/g, (ch) => '\\' + ch)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Banglog Plus//Home//EN',
    'BEGIN:VEVENT',
    'UID:' + m.asset.id + '-' + m.type + '-' + m.day + '@banglog.local',
    'DTSTAMP:' +
      now
        .toISOString()
        .replace(/\.\d{3}/, '')
        .replace(/[-:]/g, ''),
    'DTSTART;VALUE=DATE:' + m.day.replace(/-/g, ''),
    'SUMMARY:' + text,
    'BEGIN:VALARM',
    'TRIGGER:-P' + (m.type === 'warranty' ? 7 : 1) + 'D',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + text,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(icalLine)
    .join('\r\n')
}

// Isolated from repair history. Hints read only text assets and never open inspection photos.
export async function houseFile(next?: House, assetsOnly = false): Promise<House> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('banglog-house-v1' + (connectedHome()?.id || ''), 1)
    request.onupgradeneeded = () => request.result.createObjectStore('house')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(Error('blocked'))
  })
  try {
    return await new Promise<House>((resolve, reject) => {
      const tx = db.transaction('house', next ? 'readwrite' : 'readonly')
      const store = tx.objectStore('house')
      const row = store.get('assets')
      const info = !next && !assetsOnly ? store.get('info') : null
      const moves = !next && !assetsOnly ? store.get('moves') : null
      let stale = false
      row.onsuccess = () => {
        if (!next) return
        if ((row.result?.rev ?? 0) !== next.rev) {
          stale = true
          tx.abort()
          return
        }
        store.put({ assets: next.assets, rev: next.rev + 1 }, 'assets')
        store.put(next.info, 'info')
        store.put(next.moves, 'moves')
      }
      tx.oncomplete = () =>
        resolve(
          next
            ? { ...next, rev: next.rev + 1 }
            : { ...emptyHouse, ...row.result, info: info?.result || emptyInfo, moves: moves?.result || [] },
        )
      tx.onabort = () => reject(stale ? Error('stale') : tx.error)
    })
  } finally {
    db.close()
  }
}

export function snapshotReady(p: Snapshot, today = localDay()) {
  return (
    !!(p.notes.trim() || p.photo) &&
    p.day >= '1800-01-01' &&
    p.day <= today &&
    /^\d{4}-\d\d-\d\d$/.test(p.day) &&
    Number.isFinite(Date.parse(p.day)) &&
    new Date(p.day).toISOString().slice(0, 10) === p.day
  )
}
export function validPair(move: Comparison, today = localDay()) {
  const { before, after } = move
  const started = !!(after.day || after.photo || after.notes.trim())
  return (
    snapshotReady(before, today) && (!started || (snapshotReady(after, today) && after.day >= before.day))
  )
}

export function profileHouse(house: House, p: Profile): House {
  const nickname = [p.building, p.unit].filter(Boolean).join(' ').slice(0, 44)
  const item: Asset = {
    ...newAsset(),
    id: p.id,
    kind: p.kind || 'unknown',
    name: p.asset || p.code || '',
    room: p.room || '',
    code: p.code || '',
  }
  return {
    ...house,
    info: { ...house.info, nickname: house.info.nickname || nickname },
    assets: item.name && !house.assets.some((a) => a.id === p.id) ? [item, ...house.assets] : house.assets,
  }
}

import { genuine, type Asset } from './House'
import { followDay } from './fieldReview'
import type { Entry } from './state'
import type { Lang } from './locale'
import { commonRooms, roomName } from './roomNames'
export { commonRooms } from './roomNames'

export function guessArea(text: string, lang: Lang) {
  const patterns = [
    /거실|living room|リビング|客厅|sala de estar|phòng khách/iu,
    /주방|부엌|싱크대|kitchen|キッチン|厨房|cocina|bếp/iu,
    /욕실|화장실|bathroom|浴室|トイレ|卫生间|baño|phòng tắm/iu,
    /안방|침실|bedroom|寝室|卧室|dormitorio|phòng ngủ/iu,
    /현관|entryway|玄関|玄关|entrada|lối vào/iu,
    /베란다|발코니|balcony|ベランダ|阳台|balcón|ban công/iu,
  ]
  const matches = patterns.flatMap((p, i) => (p.test(text) ? [i] : []))
  return matches.length === 1 ? commonRooms(lang)[matches[0]] : undefined
}

export type EventRow = {
  at: number
  item?: Asset
  e?: Entry
  type: 'open' | 'visit' | 'complete' | 'asset' | 'again' | 'fine'
  visit?: NonNullable<Entry['visits']>[number]
}
export function timeline(history: Entry[], assets: Asset[], area = '') {
  const events: EventRow[] = []
  for (const item of assets) {
    if (area && roomName(item.room, 'ko') !== roomName(area, 'ko')) continue
    const at = Date.parse((item.purchased || '') + 'T12:00:00')
    if (Number.isFinite(at)) events.push({ item, at, type: 'asset' })
  }
  for (const e of history) {
    if (!genuine(e) || (area && roomName(e.room, 'ko') !== roomName(area, 'ko'))) continue
    if (e.done && e.followUp)
      events.push({ e, type: e.followUp.recurred ? 'again' : 'fine', at: e.followUp.at })
    if (e.done && e.completedAt) events.push({ e, type: 'complete', at: e.completedAt })
    for (const visit of e.visits ?? []) events.push({ e, type: 'visit', at: visit.at, visit })
    events.push({ e, type: 'open', at: e.created })
  }
  return events.sort((a, b) => b.at - a.at)
}
export function followCalendar(at: number, id: string, title: string, now = Date.now()) {
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const start = Math.ceil(followDay(at) / 60000) * 60000
  const day = stamp(start).slice(0, 8)
  const label = title.replace(/[\r\n\\;,]/g, ' ')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Banglog Plus//Check//EN',
    'BEGIN:VEVENT',
    'UID:' + id.replace(/[^a-zA-Z0-9-]/g, '') + '-' + day + '@banglog',
    'DTSTAMP:' + stamp(now),
    'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + 600000),
    'SUMMARY:' + label,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    'DESCRIPTION:' + label,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}

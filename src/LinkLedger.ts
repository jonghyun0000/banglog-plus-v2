import { connectedHome } from './connection'
import { records, type Entry } from './state'
import { mergeTicket } from './fieldReview'
import { getSetting } from './locale'
import type { Access, Room } from './workModel'

type Saved = { access: Access; entryId?: string }
export function linkedTicket(id: string, byTicket = false): Saved | undefined {
  try {
    const list = JSON.parse(getSetting('rooms')) as Saved[]
    return list.find((i) => i.access?.role === 'owner' && (byTicket ? i.access.id === id : i.entryId === id))
  } catch {
    return
  }
}
export function entryLink(e: Entry) {
  return e.ticketId ? linkedTicket(e.ticketId, true) : linkedTicket(e.id)
}
export function roomAddress(a: Access) {
  return '#work/' + a.id + '/' + a.role + '/' + a.key
}

export function recordsChanged() {
  window.dispatchEvent(new Event('banglog-records'))
}
export async function storeEntry(e: Entry) {
  await records('save', e)
  recordsChanged()
}

// Keep only a local status stub for a newly linked case. No raw notes or images
// unless the resident already saved them with separate device consent.
export async function cacheTicket(room: Room, original?: Entry) {
  const scope = connectedHome()?.id
  const w = room.ticket
  if (room.access.role !== 'owner' || w.trial) return
  const local = linkedTicket(w.id, true)
  if (!local?.entryId || local.access.key !== room.access.key) return
  try {
    const old = (await records('list')).find((x) => x.id === local.entryId)
    if (
      connectedHome()?.id !== scope ||
      (!old && !original) ||
      (old?.ticketId && old.ticketId !== w.id) ||
      (old?.ticketRevision ?? 0) >= w.rev
    )
      return
    const base: Entry = old ?? {
      id: original!.id,
      created: original!.created,
      kind: original!.kind,
      source: 'manual',
      answer: original!.answer,
      note: '',
      room: original!.room,
      size: original!.size,
      scope: original!.scope,
    }
    await storeEntry({ ...mergeTicket(base, w), ticketRevision: w.rev })
  } catch {
    window.dispatchEvent(new Event('banglog-store-error'))
  }
}

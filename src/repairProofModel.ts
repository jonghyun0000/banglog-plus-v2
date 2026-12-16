import type { Role, Ticket } from './workModel'

export type ProofSide = 'before' | 'after'
export type ProofPhoto = {
  side: ProofSide
  visit: number
  role: Exclude<Role, 'tech'>
  at: number
  photo: string
}
// The pilot keeps thumbnails inside the encrypted room, not in a public file store.
export const maxProofPhotos = 8
export const activeVisit = (ticket: Ticket) => ticket.history?.length ?? 0

export function visitPhoto(w: Ticket, visit: number, side: ProofSide): ProofPhoto | undefined {
  // An intake attachment is already shared with these viewers. Never duplicate
  // it or reuse it as the starting point for a subsequent visit.
  if (visit === 0 && side === 'before' && w.photo)
    return { side, visit, photo: w.photo, role: 'owner', at: w.created }
  return w.repairPhotos?.find((p) => p.visit === visit && p.side === side)
}

export function canAttach(w: Ticket, visit: number, side: ProofSide) {
  return (
    visit === activeVisit(w) &&
    !visitPhoto(w, visit, side) &&
    (w.repairPhotos?.length ?? 0) < maxProofPhotos &&
    (side === 'before' || (!!w.visit && (w.status === 'finished' || w.status === 'closed')))
  )
}

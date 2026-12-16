import { z } from 'zod'
import { canAttach } from '../src/repairProofModel.js'
import type { Role, Ticket } from '../src/workModel.js'
import { cleanPhoto } from './connection.js'
import { Limit } from './store.js'

const slot = z.object({ side: z.enum(['before', 'after']), visit: z.number().int().min(0).max(40) })
const change = z.union([
  slot.extend({ remove: z.literal(true) }).strict(),
  slot
    .extend({
      consent: z.literal(true),
      photo: z
        .string()
        .max(45000)
        .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/),
    })
    .strict(),
])
type Change = z.infer<typeof change>
function check(w: Ticket, role: Role, edit: Change) {
  if (role === 'tech') throw new Limit(403)
  if ('remove' in edit) {
    // A removed upload must belong to this role. The intake photo is never mutated here.
    const saved = w.repairPhotos?.find((p) => p.visit === edit.visit && p.side === edit.side)
    if (!saved || saved.role !== role) throw new Limit(403)
  } else if (!canAttach(w, edit.visit, edit.side)) throw new Limit(409)
}

// The caller verifies the room key and revision before decoding, then rechecks
// them on write. The photo is re-encoded once outside any retrying transaction.
export async function prepareProof(payload: unknown, w: Ticket, role: Role) {
  if (role === 'tech') throw new Limit(403)
  const edit = change.parse(payload)
  check(w, role, edit)
  if ('photo' in edit) edit.photo = await cleanPhoto(edit.photo)
  return edit
}

export function saveProof(w: Ticket, role: Role, edit: Change | undefined) {
  if (role === 'tech' || !edit) throw new Limit(403)
  check(w, role, edit)
  const { visit, side } = edit
  if ('remove' in edit) {
    w.repairPhotos = w.repairPhotos?.filter((p) => p.visit !== visit || p.side !== side)
    if (!w.repairPhotos?.length) delete w.repairPhotos
    return
  }
  ;(w.repairPhotos ??= []).push({ side, visit, role, photo: edit.photo, at: Date.now() })
}

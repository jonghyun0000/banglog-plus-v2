import type { Lang } from './locale'
import type { Bid, Ticket } from './workModel'
import { draft } from './draft'
import type { Entry } from './state'

// Deliberately has no access keys, storage or transport. All bids and times are illustrative.
type Provider = 'A' | 'B'
type DemoBid = Pick<Bid, 'price' | 'date'> & { id: Provider }
export type DemoTicket = Pick<Ticket, 'id' | 'brief' | 'status'> & {
  language: Lang
  wet: boolean
  bids: DemoBid[]
  selected: Provider
  followUp: boolean
  repeat: boolean
}
export type TourAction =
  | { type: 'receive'; ticket: DemoTicket }
  | { type: 'pick'; id: Provider }
  | { type: 'assign' | 'report' | 'confirm' | 'reopen' | 'returnVisit' | 'edit' }
export function sampleRequest(sample: Entry, language: Lang) {
  if (language !== 'en' || sample.kind !== 'leak' || sample.source !== 'example')
    return draft(sample, language, 'US', false, false, 'office')
  return sample.answer === 1
    ? 'Hi, water is dripping from the ceiling in Unit 4B. Can someone come check it right away? Please let me know when to expect maintenance.'
    : 'Hi, I noticed a dry stain on the ceiling in Unit 4B. I don’t see any water dripping. Could we schedule an inspection to check for a leak?'
}
export function receiveSample(sample: Entry, language: Lang): DemoTicket {
  const wet = sample.answer === 1
  return {
    id: 'BL-1042',
    language,
    wet,
    status: 'open',
    selected: 'A',
    followUp: false,
    repeat: false,
    brief: sampleRequest(sample, language),
    bids: [
      { id: 'A', date: wet ? '9:15 AM' : '10:00 AM', price: wet ? 395 : 325 },
      { id: 'B', date: wet ? '9:45 AM' : '1:00 PM', price: wet ? 350 : 280 },
    ],
  }
}
// A return visit continues the outcome even while a team is scheduled again.
export function demoStage(ticket: DemoTicket): 1 | 2 {
  if (ticket.repeat || ticket.followUp) return 2
  return ticket.status === 'open' || ticket.status === 'assigned' ? 1 : 2
}
export function nextDemo(ticket: DemoTicket, action: TourAction): DemoTicket {
  switch (action.type) {
    case 'receive': {
      const next = action.ticket
      // A resident preview can be opened without changing the request. Keep the
      // manager's selection only when the same options and symptom still apply.
      if (
        ticket.status === 'open' &&
        ticket.id === next.id &&
        ticket.wet === next.wet &&
        next.bids.some((b) => b.id === ticket.selected)
      )
        return { ...next, selected: ticket.selected }
      return next
    }
    case 'pick':
      return ticket.status === 'open' ? { ...ticket, selected: action.id } : ticket
    case 'assign':
      return ticket.status === 'open' ? { ...ticket, status: 'assigned' } : ticket
    case 'edit':
      return ticket.status === 'assigned' && !ticket.followUp && !ticket.repeat
        ? { ...ticket, status: 'open' }
        : ticket
    case 'report':
      return ticket.status === 'assigned' && !ticket.followUp ? { ...ticket, status: 'finished' } : ticket
    case 'confirm':
      return ticket.status === 'finished' ? { ...ticket, status: 'closed' } : ticket
    case 'reopen':
      return ticket.status === 'finished' ? { ...ticket, status: 'assigned', followUp: true } : ticket
    case 'returnVisit':
      return ticket.followUp && !ticket.repeat ? { ...ticket, followUp: false, repeat: true } : ticket
  }
}
export function visitSlot(ticket: DemoTicket) {
  const bid = ticket.bids.find((b) => b.id === ticket.selected)!
  return { ...bid, date: ticket.repeat ? (bid.id === 'A' ? '3:00 PM' : '4:00 PM') : bid.date }
}

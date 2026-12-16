import { translator, type Lang } from './locale'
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
  checkedAccess: boolean
  preferred?: Provider
  approval?: 'draft' | 'pending' | 'approved' | 'declined' | 'exempt'
  invoice?: 'flagged' | 'returned' | 'corrected' | 'approved'
  rescheduled?: boolean
  followUp: boolean
  repeat: boolean
}
export type TourAction =
  | { type: 'reset' | 'receive'; ticket: DemoTicket }
  | { type: 'prefer'; id?: Provider }
  | {
      type:
        | 'toggleAccess'
        | 'review'
        | 'requestApproval'
        | 'approve'
        | 'decline'
        | 'exempt'
        | 'back'
        | 'reschedule'
    }
  | { type: 'returnInvoice' | 'correctInvoice' | 'approveInvoice' }
  | { type: 'pick'; id: Provider }
  | { type: 'checkAccess' | 'assign' | 'report' | 'confirm' | 'reopen' | 'returnVisit' | 'edit' }
export function accessQuestion(lang: Lang) {
  return translator(lang)(
    '방문 시 직접 문을 열어 주실 수 있을까요? 다른 출입 방법이 필요하면 알려 주세요.',
    'Will someone be home to let the plumber in, or should we arrange access with you?',
    '訪問時はご在宅ですか？ 入室方法のご相談が必要でしたらお知らせください。',
    '您方便在家给水管工开门吗？还是需要另行商量入户方式？',
    '¿Habrá alguien para abrirle al plomero o coordinamos el acceso contigo?',
    'Sẽ có người ở nhà mở cửa cho thợ hay chúng tôi cần hẹn bạn cách vào nhà?',
  )
}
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
    checkedAccess: false,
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
    case 'reset':
      return action.ticket
    case 'receive': {
      const next = action.ticket
      // A resident preview can be opened without changing the request. Keep the
      // selected team and simulated exchange only for the same sample.
      if (
        ticket.status === 'open' &&
        ticket.id === next.id &&
        ticket.wet === next.wet &&
        next.bids.some((b) => b.id === ticket.selected)
      )
        return {
          ...next,
          preferred: ticket.preferred,
          selected: ticket.selected,
          checkedAccess: ticket.checkedAccess,
        }
      return next
    }
    case 'prefer':
      return ticket.status === 'open' && !ticket.approval
        ? { ...ticket, preferred: action.id, selected: action.id ?? ticket.selected }
        : ticket
    case 'review':
      return ticket.status === 'open' && !ticket.approval ? { ...ticket, approval: 'draft' } : ticket
    case 'back': {
      if (ticket.status !== 'open' || !ticket.approval || ticket.approval === 'declined') return ticket
      const next = { ...ticket }
      delete next.approval
      return next
    }
    case 'requestApproval':
      return ticket.status === 'open' && ticket.approval === 'draft'
        ? { ...ticket, approval: 'pending' }
        : ticket
    case 'approve':
    case 'decline':
      return ticket.status === 'open' && ticket.approval === 'pending'
        ? { ...ticket, approval: action.type === 'approve' ? 'approved' : 'declined' }
        : ticket
    case 'exempt':
      return ticket.status === 'open' && ticket.approval === 'draft'
        ? { ...ticket, approval: 'exempt', status: 'assigned' }
        : ticket
    case 'reschedule':
      return ticket.status === 'assigned' && !ticket.followUp
        ? { ...ticket, rescheduled: !ticket.rescheduled }
        : ticket
    case 'returnInvoice':
      return ticket.status === 'closed' && ticket.invoice === 'flagged'
        ? { ...ticket, invoice: 'returned' }
        : ticket
    case 'correctInvoice':
      return ticket.status === 'closed' && ticket.invoice === 'returned'
        ? { ...ticket, invoice: 'corrected' }
        : ticket
    case 'approveInvoice':
      return ticket.status === 'closed' && ticket.invoice === 'corrected'
        ? { ...ticket, invoice: 'approved' }
        : ticket
    case 'toggleAccess':
      return ticket.status === 'open' && !ticket.approval
        ? { ...ticket, checkedAccess: !ticket.checkedAccess }
        : ticket
    case 'checkAccess':
      return ticket.status === 'open' && !ticket.checkedAccess ? { ...ticket, checkedAccess: true } : ticket
    case 'pick':
      return ticket.status === 'open' && !ticket.approval ? { ...ticket, selected: action.id } : ticket
    case 'assign':
      return ticket.status === 'open' && (!ticket.approval || ticket.approval === 'approved')
        ? { ...ticket, status: 'assigned' }
        : ticket
    case 'edit': {
      if (ticket.status !== 'assigned' || ticket.followUp || ticket.repeat) return ticket
      const next: DemoTicket = { ...ticket, status: 'open' }
      delete next.approval
      delete next.rescheduled
      return next
    }
    case 'report':
      return ticket.status === 'assigned' && !ticket.followUp ? { ...ticket, status: 'finished' } : ticket
    case 'confirm':
      return ticket.status === 'finished' ? { ...ticket, status: 'closed', invoice: 'flagged' } : ticket
    case 'reopen':
      return ticket.status === 'finished' ? { ...ticket, status: 'assigned', followUp: true } : ticket
    case 'returnVisit':
      return ticket.followUp && !ticket.repeat
        ? {
            ...ticket,
            followUp: false,
            repeat: true,
            bids: ticket.bids.map((b) => (b.id === ticket.selected ? visitSlot(ticket) : b)),
            rescheduled: false,
          }
        : ticket
  }
}
export function returnVisitTime(id: Provider) {
  return id === 'A' ? '3:00 PM' : '4:00 PM'
}
export function visitSlot(ticket: DemoTicket) {
  const bid = ticket.bids.find((b) => b.id === ticket.selected)!
  const date = ticket.repeat ? returnVisitTime(bid.id) : bid.date
  return { ...bid, date: ticket.rescheduled ? (ticket.repeat ? '5:00 PM' : '2:00 PM') : date }
}

export function demoAmounts(ticket: DemoTicket) {
  const quote = visitSlot(ticket).price
  const extra = ticket.invoice === 'flagged' || ticket.invoice === 'returned' ? 45 : 0
  return { quote, extra, total: quote + extra }
}

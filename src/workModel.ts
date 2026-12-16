import type { Kind } from './guide'
export type Role = 'owner' | 'manager' | 'tech' | 'admin'
export type Access = { id: string; role: Role; key: string }
export type Bid = { id: string; name: string; price: number; scope: string; date: string }
export type Visit = { trade: Kind; cause: string; fix: string; total: number }
export const restorationSteps = ['inspect', 'repair', 'dry', 'restore'] as const
export type Stage = (typeof restorationSteps)[number]
export type StageRecord = {
  stage: number
  step: Stage
  visit: Visit
  provider?: Bid
  at: number
  confirmed: boolean
}
type OfficeDecision = { at: number; by: 'manager' | 'admin'; stage: number }
export type LandlordDecision = OfficeDecision & {
  state: 'pending' | 'approved' | 'declined' | 'waived'
  bid?: Bid
  text?: string
}
export type InvoiceDecision = OfficeDecision & {
  state: 'returned' | 'accepted'
  total: number
  reported: number
  quote?: number
  note?: string
}
export type Ticket = {
  intake?: import('./intake').Intake
  repairPhotos?: import('./repairProofModel').ProofPhoto[]
  landlord?: LandlordDecision
  invoice?: InvoiceDecision
  officeLog?: (LandlordDecision | InvoiceDecision)[]
  dispatchHold?: boolean
  dispatchBid?: string
  unit?: string
  photo?: string
  language?: import('./locale').Lang
  priority?: 'urgent' | 'check' | 'routine'
  initialPriority?: 'urgent' | 'check' | 'routine'
  priorityReviewed?: boolean
  firstReplyAt?: number
  clarificationCount?: number
  handlingMinutes?: number
  appointment?: { date: string; time?: string; response: 'pending' | 'accepted' | 'change' }

  officeId?: string
  managerEpoch?: number
  plan?: Stage[]
  stage?: number
  history?: StageRecord[]
  submittedAt?: number
  visitProvider?: Bid
  completedAt?: number
  followUp?: { at: number; recurred: boolean }
  evidence?: import('./fieldReview').Evidence
  predictionId?: string
  model?: string
  id: string
  created: number
  updated: number
  rev: number
  epoch: number
  kind: Kind
  predicted?: Kind
  country: string
  city: string
  currency: string
  brief: string
  building?: string
  scope: string
  trial: boolean
  stats: boolean
  status: 'open' | 'assigned' | 'finished' | 'closed'
  bids: Bid[]
  selected?: string
  visit?: Visit
  confirmed?: boolean
  reviewed?: boolean
  messages: { residentOnly?: boolean; stage?: number; role: Role; from?: string; text: string; at: number }[]
}
// A price, scope, provider or date change invalidates a quote-specific decision.
export function staleApproval(w: Ticket) {
  const approval = w.landlord
  if (!approval || approval.state === 'waived') return false
  const prior = approval.bid
  if (!prior) return w.bids.length > 0
  const current = w.bids.find((b) => b.id === prior.id)
  return (
    !current ||
    current.date !== prior.date ||
    current.name !== prior.name ||
    current.scope !== prior.scope ||
    current.price !== prior.price
  )
}
export type Desk = { tickets: Ticket[]; today: number; limit: number; partner: boolean; estimates: number }
export type Room = { ticket: Ticket; access: Access; invites?: Partial<Record<'tech' | 'manager', Access>> }
export type Rates = { n: number; low?: number; mid?: number; high?: number }
export function firstVisit(w: Ticket) {
  return w.history?.find((x) => x.confirmed)?.visit ?? w.visit
}
export function ticketTotal(w: Ticket) {
  // A rejected report is a superseded record, never an additional payment.
  const total = (w.history ?? []).reduce(
    (amount, item) => (item.confirmed ? amount + item.visit.total : amount),
    w.visit?.total ?? 0,
  )
  return Number(total.toFixed(4))
}
export function nextStage(w: Ticket) {
  return w.plan?.[(w.stage ?? 0) + 1]
}
export function groupAlerts(items: Ticket[]) {
  const result: Record<string, string[]> = {}
  for (const item of items) {
    if (item.trial || !item.building || item.status === 'closed' || Date.now() - item.created > 7 * 86400000)
      continue
    const k =
      item.country +
      ' · ' +
      item.city.toLowerCase() +
      ' · ' +
      item.building.toUpperCase() +
      ' · ' +
      item.kind +
      (item.officeId ? ' · ' + item.officeId : '')
    ;(result[k] ??= []).push(item.id)
  }
  return Object.entries(result).filter(([, ids]) => ids.length > 1)
}
export function rates(
  items: Ticket[],
  filter: Pick<Ticket, 'kind' | 'country' | 'city' | 'currency' | 'scope'>,
): Rates {
  const amounts = items
    .filter(
      (x) =>
        !x.trial &&
        x.status === 'closed' &&
        x.confirmed &&
        x.reviewed &&
        x.stats &&
        // The final invoice for one stage is not a full single-trade repair.
        !x.plan?.length &&
        x.visit &&
        x.visit.trade === filter.kind &&
        x.visit.total > 0 &&
        x.evidence?.paid === x.visit.total &&
        x.evidence.receipt === x.visit.total &&
        x.evidence.currency === x.currency &&
        x.country === filter.country &&
        x.currency === filter.currency &&
        x.city.toLowerCase() === filter.city.toLowerCase() &&
        x.scope === filter.scope,
    )
    .map((x) => x.visit!.total)
    .sort((a, b) => a - b)
  const n = amounts.length
  if (n < 5) return { n }
  function quantile(p: number) {
    const ix = (n - 1) * p,
      i = Math.floor(ix)
    return amounts[i] + (amounts[Math.ceil(ix)] - amounts[i]) * (ix - i)
  }
  return { n, low: quantile(0.25), mid: quantile(0.5), high: quantile(0.75) }
}

// The server resolves translation source text from a role-filtered view of the case.
export function translationSource(w: Ticket, index: number) {
  if (index === -1) return w.brief
  if (index === -2) return w.visit ? [w.visit.cause, w.visit.fix].join('\n') : undefined
  if (index <= -3) return w.bids[-index - 3]?.scope
  return w.messages[index]?.text
}

// Keep the resident's resolution independent of the manager's remaining work.
// The office inbox only needs a label, not approval messages or invoice amounts.
export function officeTask(w: Ticket) {
  if (w.status === 'open') {
    if (staleApproval(w)) return 'requote'
    if (w.landlord?.state === 'pending') return 'owner'
    if (w.landlord?.state === 'declined') return 'hold'
    if (w.bids.length) return 'bids'
    if (w.intake?.question && !w.intake.answer && !w.messages.length) return 'missing'
  }
  if (w.status === 'assigned') {
    if (w.appointment?.response === 'change') return 'change'
    if (w.appointment?.response === 'pending') return 'waiting'
    if (w.appointment?.response === 'accepted') return 'booked'
  }
  if (w.visit) {
    if (!w.invoice) return 'invoice'
    if (w.invoice.state === 'returned') return 'correction'
    if (w.status === 'finished') return 'resident'
  }
}
export type OfficeTask = ReturnType<typeof officeTask>

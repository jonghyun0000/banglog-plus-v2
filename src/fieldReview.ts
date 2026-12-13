import { firstVisit, ticketTotal, type Role, type Ticket } from './workModel.js'
import type { Entry } from './state'

export const followDay = (at: number) => at + 30 * 86400000
export type Evidence = {
  paid: number
  receipt?: number
  currency: string
  pair: boolean
  at: number
}
type Completed = { completedAt?: number; followUp?: { at: number; recurred: boolean } }
export function isDue(w: Completed, at = Date.now()) {
  return !!w.completedAt && !w.followUp && at >= followDay(w.completedAt)
}
export function matchedProof(total: number, currency: string, e?: Evidence) {
  return (
    !!e &&
    e.pair &&
    e.currency === currency &&
    e.receipt !== undefined &&
    e.paid === total &&
    e.receipt === total
  )
}
function price(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 99999999999
}
// This metadata is a resident attestation. Neither original photo nor receipt leaves the device here.
export function fieldAction(w: Ticket, role: Role, action: string, payload: unknown, now = Date.now()) {
  if (
    role !== 'owner' ||
    w.trial ||
    !w.visit ||
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  )
    return false
  const p = payload as Record<string, unknown>
  if (action === 'followUp') {
    if (
      w.status !== 'closed' ||
      !w.confirmed ||
      !isDue(w, now) ||
      typeof p.recurred !== 'boolean' ||
      Object.keys(p).length !== 1
    )
      return false
    w.followUp = { at: now, recurred: p.recurred }
    return true
  }
  if (
    action !== 'evidence' ||
    w.status !== 'closed' ||
    !w.confirmed ||
    !price(p.paid) ||
    typeof p.pair !== 'boolean' ||
    w.currency !== p.currency ||
    (p.receipt !== undefined && !price(p.receipt)) ||
    Object.keys(p).some((k) => !['paid', 'currency', 'receipt', 'pair'].includes(k))
  )
    return false
  w.evidence = {
    paid: p.paid,
    currency: w.currency,
    receipt: p.receipt as number | undefined,
    pair: p.pair,
    at: now,
  }
  // A changed attestation needs a new administrative check before it enters statistics.
  w.reviewed = false
  return true
}

export function fieldMetrics(tickets: Ticket[], now = Date.now()) {
  const approved = tickets.filter(
    (w) => !w.trial && w.status === 'closed' && w.confirmed && w.reviewed && w.stats && w.visit,
  )
  const predictions = new Set<string>()
  const evaluated = approved
    .filter(
      (w) =>
        w.predicted &&
        w.predicted !== 'unknown' &&
        firstVisit(w)?.trade &&
        firstVisit(w)?.trade !== 'unknown' &&
        w.model &&
        w.predictionId,
    )
    .filter((w) => {
      if (predictions.has(w.predictionId!)) return false
      predictions.add(w.predictionId!)
      return true
    })
  const groups = new Map<string, { model: string; n: number; correct: number }>()
  for (const w of evaluated) {
    const model = w.model!
    const row = groups.get(model) ?? { model, n: 0, correct: 0 }
    row.n++
    if (w.predicted === firstVisit(w)?.trade) row.correct++
    groups.set(model, row)
  }
  const eligible = approved.filter((w) => w.completedAt && now >= followDay(w.completedAt))
  const replies = eligible.filter(
    (w) => w.followUp && w.followUp.at >= followDay(w.completedAt!) && w.followUp.at <= now,
  )
  return {
    reviewed: approved.length,
    n: evaluated.length,
    matched: evaluated.filter((w) => firstVisit(w)?.trade === w.predicted).length,
    models: [...groups.values()],
    mismatches: evaluated.filter((w) => firstVisit(w)?.trade !== w.predicted),
    verified: approved.filter((w) => matchedProof(ticketTotal(w), w.currency, w.evidence)).length,
    eligible: eligible.length,
    answers: replies.length,
    recurred: replies.filter((w) => w.followUp?.recurred).length,
  }
}

export function withCompletion(e: Entry, now = Date.now()): Entry {
  if (!e.done) return { ...e, completedAt: undefined, followUp: undefined, paired: false }
  return {
    ...e,
    completedAt: e.completedAt ?? now,
    paired: !!(e.paired && e.image && e.afterPhoto && e.image !== e.afterPhoto),
  }
}

export function visitHistory(ticket: Ticket): Entry['visits'] {
  const past: NonNullable<Entry['visits']> = (ticket.history ?? []).map((v) => ({
    at: v.at,
    fix: v.visit.fix,
    provider: v.provider?.name,
    amount: v.visit.total,
    approved: v.confirmed,
  }))
  if (ticket.visit)
    past.push({
      at: ticket.submittedAt ?? ticket.updated,
      fix: ticket.visit.fix,
      provider: ticket.visitProvider?.name ?? ticket.bids.find((b) => b.id === ticket.selected)?.name,
      amount: ticket.visit.total,
      approved: ticket.status === 'finished' ? undefined : !!ticket.confirmed,
    })
  return past
}

export function mergeTicket(e: Entry, w: Ticket): Entry {
  const closed = !!(w.status === 'closed' && w.confirmed && w.visit)
  const visits = visitHistory(w)
  return {
    ...e,
    ticketId: w.id,
    visits,
    done: closed,
    completedAt: closed ? w.completedAt : undefined,
    followUp: w.followUp ?? e.followUp,
    actualCost: w.evidence?.paid ?? (closed ? ticketTotal(w) : e.actualCost),
    currency: w.currency,
    outcome:
      closed && w.visit
        ? {
            trade: firstVisit(w)?.trade || w.visit.trade,
            cause: firstVisit(w)?.cause || w.visit.cause,
            fix: w.visit.fix,
          }
        : e.outcome,
  }
}

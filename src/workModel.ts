import type { Kind } from './guide'
export type Role = 'owner' | 'manager' | 'tech' | 'admin'
export type Access = { id: string; role: Role; key: string }
export type Bid = { id: string; name: string; price: number; scope: string; date: string }
export type Visit = { trade: Kind; cause: string; fix: string; total: number }
export type Ticket = {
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
  messages: { role: Role; from?: string; text: string; at: number }[]
}
export type Desk = { tickets: Ticket[]; today: number; limit: number; partner: boolean; estimates: number }
export type Room = { ticket: Ticket; access: Access; invites?: Partial<Record<'tech' | 'manager', Access>> }
export type Rates = { n: number; low?: number; mid?: number; high?: number }
export function groupAlerts(items: Ticket[]) {
  const result: Record<string, string[]> = {}
  for (const item of items) {
    if (item.trial || !item.building || item.status === 'closed' || Date.now() - item.created > 7 * 86400000)
      continue
    const k =
      item.country + ' · ' + item.city.toLowerCase() + ' · ' + item.building.toUpperCase() + ' · ' + item.kind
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
        x.visit &&
        x.visit.trade === filter.kind &&
        x.visit.total > 0 &&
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

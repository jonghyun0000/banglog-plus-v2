import type { Coverage, Item, Quote } from './quoteCheck'
import { itemsFor, quoteBasis } from './quoteCheck'
import type { Entry } from './state'
import { simulateCost } from './market'
import { currencies } from './countries'

export type SampleRequest = {
  country: string
  ids: string[]
  stage: 'draft' | 'sent' | 'accepted' | 'shipped' | 'arrived'
  when?: string
  carrier?: string
  tracking?: string
  match?: string
}
export type VisitPrep = {
  samples?: SampleRequest
  trade: string
  part?: string
  detail?: string
  slot?: string
  checked?: string[]
}
export type EstimateLine = {
  label: string
  item: Item | 'other'
  status: Coverage | 'unknown'
  amount: string | null
}
export type Estimate = {
  provider: string
  currency: string | null
  total: string | null
  lines: EstimateLine[]
  taxes: 'included' | 'extra' | 'unknown'
  complete: boolean
}

export function estimateValid(estimate: Estimate, currency: string) {
  return (
    currencies.includes(currency) &&
    (!estimate.currency || estimate.currency === currency) &&
    !!estimate.total &&
    [estimate.total, ...estimate.lines.map((l) => l.amount)].every(
      (v) => v === null || (/^\d{1,12}(?:\.\d{1,4})?$/.test(v) && !!simulateCost(currency, 1, v, '0')),
    )
  )
}

export function checkEstimate(estimate: Estimate) {
  const seen = new Set<string>()
  let duplicate = false
  const included = estimate.lines.filter((l) => l.status === 'included')
  for (const { label, amount } of estimate.lines) {
    if (amount === null) continue
    const key = JSON.stringify([label.normalize('NFKC').toLowerCase().replace(/\s/g, ''), Number(amount)])
    if (seen.has(key)) duplicate = true
    seen.add(key)
  }
  const canSum =
    estimate.complete &&
    estimate.total !== null &&
    included.length > 0 &&
    included.every((l) => l.amount !== null) &&
    estimate.lines.every((l) => l.status !== 'unknown')
  // Amounts are validated decimal strings with at most 4 fractional digits.
  const asMinor = (v: string) =>
    BigInt(v.split('.')[0]) * 10000n + BigInt((v.split('.')[1] || '').padEnd(4, '0'))
  const mismatch =
    canSum && included.reduce((sum, l) => sum + asMinor(l.amount!), 0n) !== asMinor(estimate.total!)
  return { duplicate, mismatch, unpriced: estimate.lines.some((l) => l.status === 'extra' && !l.amount) }
}

export function prepareQuote(e: Entry, country: string, currency: string, estimate: Estimate): Quote | null {
  if (!estimateValid(estimate, currency) || (e.quotes?.length || 0) >= 4) return null
  const items: NonNullable<Quote['review']>['items'] = {}
  for (const item of itemsFor(e)) {
    const matching = estimate.lines.filter((l) => l.item === item)
    if (!matching.length) continue
    const { status, amount } = matching[0]
    if (status === 'unknown' || matching.some((l) => l.status !== status)) continue
    // Multiple extras may overlap. Let the resident confirm their single combined amount.
    items[item] = status === 'extra' ? { status, fee: matching.length === 1 ? amount || '' : '' } : { status }
  }
  return {
    name: estimate.provider,
    cost: estimate.total!,
    extra: '',
    review: { basis: quoteBasis(e, country), items },
    extracted: estimate,
  }
}

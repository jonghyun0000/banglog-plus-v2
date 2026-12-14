import { factTags, type CaseQuery, type Feature, type GuideTopic } from './caseQuery'
import { emergency } from './guide'
import { planForResident } from './residentPlan'
import type { Entry } from './state'

// A public guide is identical for everyone viewing that topic. Only a new,
// consented check may add facts. Neither request accepts user-written content.
export type GuideRequest = Pick<CaseQuery, 'jurisdiction'> & { guide: GuideTopic } & (
    | { review: true; consent: true; facts: Feature[] }
    | { publicGuide: true }
  )

export function guideRequest(e: Entry, country: string): GuideRequest | null {
  const { place, issue, role, cause } = planForResident(e, country)
  if (
    !place ||
    emergency(e.kind, e.answer) ||
    e.done ||
    e.advice?.urgent ||
    e.diagnosis?.urgent ||
    e.diagnosis?.condition === 'retake'
  )
    return null
  const guide = cause === 'shared' ? 'shared' : cause === 'defect' ? 'defect' : issue
  // An owner's own repairs don't imply a landlord/tenant dispute.
  if ((guide === 'finish' || guide === 'other') && role === 'owner') return null
  const base = { jurisdiction: place, guide } as const
  if (!e.run?.caseConsent) return { ...base, publicGuide: true }
  const tags = new Set<Feature>()
  if (cause === 'neighbor' && factTags(e.note).includes('upstairs')) tags.add('upstairs')
  if (cause === 'shared') tags.add('shared')
  if (role === 'tenant') tags.add('tenant')
  if (e.diagnosis?.sign === 'ceiling_water_mark' || e.advice?.area === '천장') tags.add('ceiling')
  if (e.kind === 'wallpaper') tags.add('wall')
  if (e.kind === 'floor') tags.add('floor')
  for (const tag of factTags(e.note)) if (tag !== 'tenant' || role !== 'owner') tags.add(tag)
  return { ...base, review: true, consent: true, facts: [...tags].slice(0, 5) }
}

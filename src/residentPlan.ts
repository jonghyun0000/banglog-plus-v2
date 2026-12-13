import type { Entry } from './state'
import { getTrade } from './guide'
import type { bases } from './residentBasis'
import { suggestCase, type CaseScope } from './caseQuery'

export const situationIds = [
  'leak',
  'drain',
  'mold',
  'noise',
  'finish',
  'deposit',
  'defect',
  'other',
] as const
export type Situation = (typeof situationIds)[number]
export type Cause = NonNullable<Entry['repairCause']>
export type Recipient = 'landlord' | 'office' | 'provider'
export function residentIssue(e: Entry): Situation {
  const kind = getTrade(e.kind, e.answer)
  const topic = e.advice?.topic
  const hint = suggestCase(kind, e.note, topic)?.specific
  // A mention of restoration or a deposit is not itself a deduction dispute.
  if (
    topic === 'deposit' ||
    (hint === 'deposit' &&
      /공제|차감|제하|빼겠|빼고|뺀대|빼려|깎겠|정산|반환|안\s*준|deduct|withhold|deposit (?:return|refund)|敷金.*(?:控除|返|精算|引)|押金.*(?:退|扣)|(?:退|扣).*押金|descuent|deducci|devolu|trừ|hoàn tiền cọc/iu.test(
        e.note,
      ))
  )
    return 'deposit'
  if (topic?.includes('noise') || (e.advice?.trade === '관리사무소' && /소음|진동/.test(e.advice.title)))
    return 'noise'
  if (kind === 'drain' || topic === 'toilet' || topic === 'drain_odor') return 'drain'
  if (kind === 'leak') return 'leak'
  if (kind === 'unknown' && hint === 'noise') return 'noise'
  if (kind === 'moisture' || hint === 'mold' || (kind === 'silicone' && e.answer === 2)) return 'mold'
  if (hint === 'defect') return 'defect'
  if (['wallpaper', 'floor', 'tile', 'silicone'].includes(kind)) return 'finish'
  if (kind === 'unknown' && (hint === 'leak' || hint === 'drain')) return hint
  return 'other'
}

export function regionFor(e: Entry, country: string): CaseScope | undefined {
  if (country === 'KR') return 'KR'
  if (e.caseScope === 'US-CA' && (!country || country === 'US')) return 'US-CA'
  if (!country && e.caseScope === 'KR') return 'KR'
}
export function causesFor(issue: Situation): Cause[] {
  if (issue === 'noise' || issue === 'deposit') return []
  return [
    'unknown',
    'wear',
    'accident',
    'shared',
    ...(['leak', 'drain', 'mold'].includes(issue) ? ['neighbor' as const] : []),
    'defect',
  ]
}
export type Role = Entry['residentRole']
function basisKey(
  issue: Situation,
  cause: Cause,
  role: Role,
  place: CaseScope | undefined,
): keyof typeof bases | undefined {
  if (!place) return
  const kr = place === 'KR'
  if (issue === 'deposit') return kr ? 'krDeposit' : 'caDeposit'
  if (issue === 'noise') return kr ? 'krNoise' : 'caNoise'
  if (cause === 'accident') return role === 'owner' ? undefined : kr ? 'krAccident' : 'caAccident'
  if (cause === 'defect' || (issue === 'defect' && cause === 'unknown')) return kr ? 'krDefect' : 'caDefect'
  if (cause === 'shared' && !(issue === 'leak' && kr)) return kr ? 'krShared' : 'caShared'
  if (issue === 'leak') return kr ? 'krLeak' : 'caLeak'
  if (cause === 'neighbor') return
  if (issue === 'drain' && !kr && cause === 'unknown') return 'caDrain'
  if (role === 'owner') return
  if (issue === 'mold') return kr ? 'krMold' : 'caMold'
  return kr ? 'krRepair' : issue === 'finish' ? 'caFinish' : 'caRepair'
}

function payerFor(issue: Situation, cause: Cause, role: Role, place: CaseScope | undefined) {
  if (issue === 'deposit') return place === 'US-CA' ? 'caDeduction' : 'deposit'
  if (issue === 'noise') return 'noise'
  if (cause === 'shared') return place === 'US-CA' ? 'hoa' : 'shared'
  if (cause === 'neighbor') return 'neighbor'
  if (cause === 'accident') return 'accident'
  if (cause === 'defect' || (issue === 'defect' && cause === 'unknown')) return 'defect'
  if (cause === 'unknown' && ['leak', 'mold', 'drain'].includes(issue)) {
    if (role === 'owner') return issue === 'leak' ? 'leak' : 'owner'
    if (issue === 'leak') return role === 'tenant' ? 'rentalLeak' : 'leak'
    return issue === 'mold' ? 'mold' : 'drain'
  }
  if (role === 'owner') return 'owner'
  if (issue === 'finish') return cause === 'wear' ? 'worn' : 'finish'
  return cause === 'wear' ? 'wear' : 'general'
}

const proofByIssue = {
  leak: ['spread', 'pipe', 'split'],
  drain: ['outlets', 'clog', 'quote'],
  mold: ['spots', 'moisture', 'damage'],
  finish: ['before', 'terms', 'patch'],
  noise: ['when', 'impact', 'log'],
  deposit: ['before', 'lease', 'charges'],
  defect: ['agreement', 'sequence', 'quote'],
  other: ['symptom', 'report', 'quote'],
} as const

export function planForResident(e: Entry, country: string) {
  const place = regionFor(e, country)
  const issue = residentIssue(e)
  const causes = causesFor(issue)
  const cause = e.repairCause && causes.includes(e.repairCause) ? e.repairCause : 'unknown'
  const role = issue === 'deposit' ? 'tenant' : e.residentRole
  const owner = role === 'owner'
  const shared = cause === 'shared' || cause === 'neighbor'
  const manager =
    shared ||
    issue === 'noise' ||
    issue === 'leak' ||
    (issue === 'drain' && e.answer === 1) ||
    e.advice?.trade === '관리사무소'
  const builder = cause === 'defect' || (issue === 'defect' && cause === 'unknown')
  const first: Recipient =
    issue === 'deposit' ? 'landlord' : manager ? 'office' : owner ? 'provider' : 'landlord'
  const route =
    issue === 'deposit'
      ? 'settle'
      : issue === 'noise'
        ? 'mediate'
        : builder && owner
          ? 'builder'
          : first === 'office'
            ? owner
              ? 'inspect'
              : 'both'
            : owner
              ? 'estimate'
              : role === 'tenant'
                ? 'notify'
                : 'either'
  const recipients: Recipient[] = [first]
  if (first === 'office' && !owner) recipients.push('landlord')
  if (first === 'landlord' && issue !== 'deposit') recipients.push('office')
  if (first === 'provider') recipients.push('office')
  const proof: ((typeof proofByIssue)[Situation][number] | 'boundary' | 'incident')[] = [
    ...proofByIssue[issue],
  ]
  if (issue === 'finish' && owner) proof[1] = 'report'
  if (cause === 'shared' || cause === 'neighbor') proof[1] = 'boundary'
  if (cause === 'defect' && issue !== 'defect') proof[1] = 'agreement'
  if (cause === 'accident') proof[1] = 'incident'
  return {
    issue,
    place,
    causes,
    cause,
    role,
    payer: payerFor(issue, cause, role, place),
    basis: basisKey(issue, cause, role, place),
    recipients,
    route,
    proof,
  }
}
export type ResidentPlan = ReturnType<typeof planForResident>

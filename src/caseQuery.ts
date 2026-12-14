import type { Kind } from './guide'
import type { Advice, Diagnosis } from './diagnosis'

// Location is an explicit user choice. Language, currency and IP address are not jurisdictions.
export const scopes = ['KR', 'US-CA'] as const
export type CaseScope = (typeof scopes)[number]
export const issues = [
  'water',
  'repair',
  'deposit',
  'nuisance',
  'premises',
  'fire',
  'defects',
  'work',
  'hoa',
  'disclosure',
] as const
export type Issue = (typeof issues)[number]
export const specifics = [
  'leak',
  'drain',
  'mold',
  'noise',
  'deposit',
  'common',
  'repair',
  'defect',
  'fire',
  'injury',
  'contract',
  'disclosure',
] as const
export type Specific = (typeof specifics)[number]
export const features = [
  'upstairs',
  'ceiling',
  'floor',
  'wall',
  'bathroom',
  'roof',
  'tenant',
  'insurance',
  'shared',
  'plumbing',
  'noise',
  'mold',
] as const
export type Feature = (typeof features)[number]
export type CaseQuery = {
  jurisdiction: CaseScope
  issue: Issue
  specific?: Specific
  facts?: Feature[]
  offset?: number
}
const clues: Record<Feature, RegExp> = {
  upstairs:
    /위층|윗층|윗집|위집|아랫집|아래층|upstairs|downstairs|unit above|上の階|楼上|piso de arriba|tầng trên/iu,
  ceiling: /천장|천정|ceiling|天井|天花板|techo|trần nhà/iu,
  floor: /바닥|온돌|마루|장판|flooring|hardwood|floor damage|床材|地板|suelo|sàn nhà/iu,
  wall: /벽지|도배|wallpaper|wall covering|壁紙|墙纸|papel pintado|giấy dán/iu,
  bathroom: /화장실|욕실|bathroom|toilet|shower|浴室|卫生间|baño|phòng tắm/iu,
  roof: /옥상|지붕|roof|屋根|屋顶|tejado|mái nhà/iu,
  tenant: /세입자|집주인|임차|임대|전세|월세|tenant|landlord|rental|賃貸|租户|alquiler|thuê/iu,
  insurance: /보험|insur|保険|保险|seguro|bảo hiểm/iu,
  shared: /공용|공동배관|common (?:area|pipe)|shared pipe|共用|公共区域|zona común|khu chung/iu,
  plumbing: /배관|수도관|하수관|pipes?|plumbing|配管|水管|tubería|đường ống/iu,
  noise: /소음|noise|騒音|噪音|ruido|tiếng ồn/iu,
  mold: /곰팡이|mou?ld|カビ|霉菌|moho|nấm mốc/iu,
}
export const factTags = (note: string) => features.filter((f) => clues[f].test(note)).slice(0, 5)
export type Citation = {
  id: string
  number: string
  court: string
  date: string
  url: string
  title: string
  excerpt: string
  source: string
  locality?: string
  section?: string
}
export type CaseResult = CaseQuery & {
  cases: Citation[]
  total: number
  review?: { id: string; quote: string; check: 'scope' | 'timeline' | 'records'; model: string } | null
  limitation: 'historical-only'
}
export const byIssue: Record<Issue, Specific[]> = {
  water: ['leak', 'drain'],
  repair: ['mold', 'repair'],
  deposit: ['deposit'],
  nuisance: ['noise'],
  premises: ['injury'],
  fire: ['fire'],
  defects: ['defect'],
  work: ['contract'],
  hoa: ['common'],
  disclosure: ['disclosure'],
}
const selectors: [Specific, RegExp][] = [
  [
    'deposit',
    /보증금|전세금|퇴거.*정산|원상회복|원상복구|security deposit|deposit refund|敷金|押金|depósito|fianza|tiền cọc/iu,
  ],
  [
    'common',
    /공용\s*(?:부|관|시설|배관|부분)|입주자대표|관리규약|공동배관|\bhoa\b|common (?:area|pipe)|共用部|公用管|公共区域|zona común|khu vực chung/iu,
  ],
  [
    'contract',
    /공사대금|공사비|하도급|시공계약|공사계약|contractor|construction contract|工事代金|工程款|contratista|nhà thầu/iu,
  ],
  [
    'disclosure',
    /매도인|공인중개|중개사|고지의무|매매계약|seller|disclos(?:e|ure)|売主|卖家|vendedor|người bán/iu,
  ],
  [
    'repair',
    /수선의무|임대인.*(?:수선|수리)|집주인.*(?:수선|수리)|landlord.*(?:fix|repair)|修繕義務|房东.*维修|arrendador.*repar|chủ nhà.*sửa/iu,
  ],
  ['injury', /넘어져|다쳤|다친|부상|injur(?:y|ed)|slip(?:ped)? and f[ae]ll|けが|受伤|lesión|bị thương/iu],
  [
    'defect',
    /시공하자|하자보수|시공.?불량|부실공사|construction defect|施工不良|施工缺陷|defecto de construcción|lỗi thi công/iu,
  ],
  ['fire', /화재|발화|house fire|fire damage|火災|火灾|incendio|hỏa hoạn/iu],
  ['drain', /배수|역류|하수|오수|drain|sewage|sewer|排水|下水道|desagüe|thoát nước/iu],
  ['mold', /곰팡이|mou?ld\b|カビ|霉菌|moho|nấm mốc/iu],
  ['leak', /누수|물(?:이)?\s*새|물샘|leak(?:age|ing|ed|s)?\b|水漏|漏水|gotera|filtración|rò rỉ/iu],
  ['noise', /소음|진동|noise|noisy|騒音|噪音|ruido|tiếng ồn/iu],
]
export function suggestCase(
  kind: Kind,
  note = '',
  topic?: Advice['topic'],
): Omit<CaseQuery, 'jurisdiction'> | null {
  const matches = selectors.filter(([, p]) => p.test(note)).map(([key]) => key)
  if (topic === 'deposit') return { issue: 'deposit', specific: 'deposit', facts: factTags(note) }
  const explicit = matches.find((key) =>
    ['deposit', 'disclosure', 'contract', 'injury', 'fire'].includes(key),
  )
  const symptoms = matches.find((key) => ['leak', 'drain', 'mold', 'noise'].includes(key))
  const specific =
    explicit ??
    symptoms ??
    (kind === 'leak' || kind === 'drain'
      ? kind
      : topic === 'toilet' || topic === 'drain_odor'
        ? 'drain'
        : topic?.includes('noise')
          ? 'noise'
          : matches[0])
  if (!specific) return null
  const issue = issues.find((k) => byIssue[k].includes(specific))
  return issue ? { issue, specific, facts: factTags(note) } : null
}
export function caseForReadout(
  jurisdiction: CaseScope | undefined,
  note: string,
  answer: Diagnosis | Advice,
) {
  if (
    !jurisdiction ||
    answer.urgent ||
    ('condition' in answer && answer.condition === 'retake') ||
    ('topic' in answer && answer.topic === 'unrelated')
  )
    return null
  const selected = suggestCase(answer.kind, note, 'topic' in answer ? answer.topic : undefined)
  return selected ? { jurisdiction, ...selected } : null
}

export const topics = {
  leak: ['water', 'leak'],
  drain: ['water', 'drain'],
  mold: ['repair', 'mold'],
  noise: ['nuisance', 'noise'],
  deposit: ['deposit', 'deposit'],
  defect: ['defects', 'defect'],
  shared: ['hoa', 'common'],
  finish: ['repair', 'repair'],
  other: ['repair', 'repair'],
} as const satisfies Record<import('./residentPlan').Situation | 'shared', readonly [Issue, Specific]>
export type GuideTopic = keyof typeof topics

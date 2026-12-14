import korea from './cases/kr.json' with { type: 'json' }
import california from './cases/ca.json' with { type: 'json' }
import recent from './cases/recent.json' with { type: 'json' }
import {
  byIssue,
  factTags,
  issues,
  type CaseQuery,
  type CaseResult,
  type CaseScope,
  type Citation,
  type Specific,
} from '../src/caseQuery.js'

export type RecordOfCase = Citation & { topic: string; hash: string }
export const library: Record<CaseScope, RecordOfCase[]> = { KR: korea, 'US-CA': [...california, ...recent] }
const signals: Record<Specific, RegExp> = {
  leak: /누수|누출된 물|물이 (?:새|스며)|방수(?:층|공사)|급수관|배관.*파열|\bleak(?:s|age|ing|ed)?\b|water (?:damage|intrusion|infiltration|penetration|seepage)|burst pipe/iu,
  drain: /배수|하수|오수|역류|하수관|배출관|sew(?:er|age)|drain(?:age|s|pipe)?\b|backflow/iu,
  mold: /곰팡이|결로|mou?ld\b|mildew/iu,
  noise: /소음|진동|noise|noisy|vibration|loud music/iu,
  deposit: /보증금|전세금|원상회복|원상복구|security deposit|tenant.s deposit|refund.{0,20}deposit/iu,
  common:
    /공용|관리단|입주자대표|공동시설|관리규약|homeowners[’'s ]*association|\bHOA\b|common (?:area|element|interest)|association.s board/iu,
  repair: /수선|유지.{0,8}의무|수리비|보수의무|repair|habitab|untenantable|uninhabitable/iu,
  defect: /하자|부실시공|시공상|defect|faulty construction|deficienc/iu,
  fire: /화재|발화|소실|불이 나|fire\b|burn(?:ed|t) down/iu,
  injury: /추락|넘어져|상해|다쳐|사망|부상|injur|fell\b|slip(?:ped)?\b/iu,
  contract: /공사대금|공사비|도급|시공계약|contractor|construction contract|construction agreement/iu,
  disclosure: /고지|설명[을 ]*의무|중개|매도인|disclos|misrepresent|seller|real estate broker/iu,
}
const topicOf = (c: RecordOfCase) => (c.topic === 'lease-end' ? 'deposit' : c.topic)
const local = (c: RecordOfCase) => c.locality === 'santa-clara' || c.locality === 'san-mateo'
export function inventory() {
  return Object.entries(library).map(([jurisdiction, rows]) => {
    const dates = rows.map((x) => x.date).sort()
    return {
      jurisdiction,
      count: rows.length,
      from: dates[0],
      through: dates.at(-1),
      local: jurisdiction === 'US-CA' ? rows.filter(local).length : undefined,
      topics: Object.fromEntries(
        [...new Set(rows.map((r) => r.topic))]
          .sort()
          .map((topic) => [topic, rows.filter((c) => c.topic === topic).length]),
      ),
    }
  })
}
// A topical label alone cannot answer a specific symptom. E.g. a view dispute
// and a noise dispute are both nuisance cases, but are not interchangeable.
export function searchCases(q: CaseQuery): CaseResult {
  const { jurisdiction, issue, specific, facts = [], offset = 0 } = q
  if (
    !Object.hasOwn(library, jurisdiction) ||
    !issues.includes(issue) ||
    (specific && !byIssue[issue].includes(specific))
  )
    throw Error('scope')
  const hits = library[jurisdiction]
    .flatMap((c) => {
      if (
        topicOf(c) !== issue &&
        !(issue === 'repair' && specific === 'mold' && ['water', 'defects'].includes(c.topic)) &&
        !(
          specific === 'noise' &&
          c.topic === 'repair' &&
          /층간소음|neighbor.{0,20}noise/iu.test(c.excerpt)
        ) &&
        !(specific === 'common' && c.topic === 'water' && /공용|common (?:area|pipe)/iu.test(c.excerpt))
      )
        return []
      if (specific && !signals[specific].test(c.excerpt)) return []
      const tags = factTags(c.excerpt)
      const home =
        /거주|다가구|주택|아파트|세대|층간소음|위층|아래층|마루|도배|residen(?:ce|tial)|apartment|condominium|homeowner|dwelling|upstairs|downstairs|house\b/iu.test(
          c.excerpt,
        )
      const nonHome =
        /가구전시장|공장|백화점|상가건물|점포|물류센터|고속도로|철도|commercial building|office building|parking garage/iu.test(
          c.excerpt,
        )
      const close =
        specific === 'noise'
          ? /층간소음|loud music|noisy neighbors|neighbor.{0,20}noise/iu.test(c.excerpt)
          : specific === 'leak'
            ? /위층|천장|도배|온돌마루|공용부분인 외벽|ceiling|upstairs|water leak|pipe leaked/iu.test(
                c.excerpt,
              )
            : specific === 'mold'
              ? /곰팡이|mou?ld/iu.test(c.excerpt)
              : false
      // Residential fact patterns take precedence over a newer case with a generic keyword.
      const residentialMatch =
        (specific === 'leak' &&
          /위층|아래층|공용부분인 외벽|water heater|upstairs|downstairs/iu.test(c.excerpt)) ||
        (specific === 'noise' &&
          /층간소음으로 인한|층간소음 문제로 분쟁|neighbor.{0,20}noise/iu.test(c.excerpt)) ||
        (specific === 'drain' && /하수도 배관|하수배관|sewer pipe|sewage|sewer line/iu.test(c.excerpt))
      const priority =
        (specific === 'deposit' &&
        /원상복구비|원상회복비|repair costs|itemized|written accounting/i.test(c.excerpt)
          ? 12
          : 0) +
        (specific === 'leak' && /upstairs apartment/i.test(c.excerpt) ? 7 : 0) +
        (specific === 'repair' && /사소한|소규모의 수선/i.test(c.excerpt) ? 7 : 0) +
        (specific === 'deposit' && /공제|원상복구비|deduct|accounting|retained/i.test(c.excerpt) ? 12 : 0) +
        (specific === 'repair' && /사소한|수선의무의 범위|habitability/i.test(c.excerpt) ? 7 : 0) +
        (residentialMatch ? 4 : 0) +
        (specific === 'drain' && /sewage backups? into|하수도 배관/iu.test(c.excerpt) ? 5 : 0) +
        10 * facts.filter((f) => tags.includes(f)).length +
        (close ? 5 : 0) -
        (specific === 'repair' && tags.includes('noise') && !facts.includes('noise') ? 6 : 0) +
        (home ? 3 : 0) -
        (nonHome ? 6 : 0) +
        (local(c) ? 3 : 0) +
        (c.court.includes('대법원') || c.court.includes('Supreme Court') ? 1 : 0)
      return [{ c, priority }]
    })
    .sort(
      (a, b) => b.priority - a.priority || b.c.date.localeCompare(a.c.date) || a.c.id.localeCompare(b.c.id),
    )
  return {
    jurisdiction,
    issue,
    specific,
    limitation: 'historical-only',
    total: hits.length,
    offset,
    facts,
    cases: hits.slice(offset, offset + 3).map(({ c }) => {
      const { id, number, court, date, url, title, excerpt, source, locality, section } = c
      return { id, number, court, date, url, title, excerpt, source, locality, section }
    }),
  }
}
export function matchesSignal(quote: string, specific?: Specific) {
  return !specific || signals[specific].test(quote)
}

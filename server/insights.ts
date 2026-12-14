import { z } from 'zod'
import { choices, steps, type InsightSummary, type Pulse } from '../src/insightModel.js'
import { equals, Limit, mac, state } from './store.js'

// Only a session's highest milestone and its first voluntary answer survive.
// Four independent snapshots reduce contention when several people try the demo together.
type Row = Omit<Pulse, 'id'>
type Days = Record<string, Record<string, Row>>
const shards = ['a', 'b', 'c', 'd']
const path = (suffix: string) => 'insights/' + suffix
const blank = (): Days => ({})
const dates = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' })
const pulse = z
  .object({
    id: z.string().uuid(),
    lang: z.enum(['ko', 'en', 'ja', 'zh', 'es', 'vi']),
    step: z.enum(steps),
    feedback: z.enum(choices).optional(),
  })
  .strict()

function offsetDate(today: string, days: number) {
  return new Date(Date.parse(today) - days * 86400000).toISOString().slice(0, 10)
}

// Returning from state() with write=true would upload even an unchanged blob.
class Unchanged extends Error {}
async function record(input: Pulse, today: string) {
  const hash = mac('insights/session/' + input.id.toLowerCase()).slice(0, 22)
  const shard = shards[hash.charCodeAt(0) % shards.length]
  if (input.feedback && steps.indexOf(input.step) < steps.indexOf('inbox')) throw new Limit(400)
  const cutoff = offsetDate(today, 29)
  try {
    await state(path(shard), blank, true, (days) => {
      let previous: Row | undefined
      for (const [date, rows] of Object.entries(days)) {
        if (date < cutoff) delete days[date]
        else if (rows[hash]) previous = rows[hash]
      }
      if (previous) {
        if (previous.feedback && input.feedback && previous.feedback !== input.feedback) throw new Limit(409)
        const progress = steps.indexOf(input.step) > steps.indexOf(previous.step)
        if (!progress && (!input.feedback || previous.feedback)) throw new Unchanged()
        if (progress) previous.step = input.step
        if (input.feedback) previous.feedback = input.feedback
      } else {
        const cohort = (days[today] ??= {})
        if (Object.keys(cohort).length >= 512) throw new Limit(429)
        cohort[hash] = { step: input.step, lang: input.lang, feedback: input.feedback }
      }
    })
  } catch (error) {
    if (!(error instanceof Unchanged)) throw error
  }
  return { ok: true }
}

async function report(today: string, period: number) {
  const from = offsetDate(today, period - 1)
  const totals: InsightSummary = {
    from,
    through: today,
    counts: { visit: 0, shown: 0, start: 0, inbox: 0, assigned: 0, closed: 0 },
    responses: { ready: 0, access: 0, timing: 0, spread: 0, other: 0 },
    languages: {},
  }
  const data = await Promise.all(shards.map((suffix) => state(path(suffix), blank, false, (rows) => rows)))
  for (const days of data) {
    for (const [date, rows] of Object.entries(days)) {
      if (date < from || date > today) continue
      for (const { lang, step, feedback } of Object.values(rows)) {
        totals.languages[lang] = (totals.languages[lang] ?? 0) + 1
        for (const milestone of steps) {
          totals.counts[milestone]++
          if (milestone === step) break
        }
        if (feedback) totals.responses[feedback]++
      }
    }
  }
  return totals
}

export async function processInsights(action: string, auth: unknown, payload: unknown) {
  const today = dates.format(Date.now())
  if (action === 'pulse') {
    if (auth !== undefined) throw new Limit(400)
    return record(pulse.parse(payload), today)
  }
  if (action !== 'insights' || typeof auth !== 'string' || !equals(auth, mac('admin'))) throw new Limit(403)
  const period = z
    .union([z.literal(1), z.literal(7), z.literal(30)])
    .default(30)
    .parse(payload)
  return report(today, period)
}

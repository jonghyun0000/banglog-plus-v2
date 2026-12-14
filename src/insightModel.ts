import type { Lang } from './locale'

export const steps = ['visit', 'shown', 'start', 'inbox', 'assigned', 'closed'] as const
export const choices = ['ready', 'access', 'timing', 'spread', 'other'] as const
export type Step = (typeof steps)[number]
export type Feedback = (typeof choices)[number]
export type Pulse = { id: string; step: Step; lang: Lang; feedback?: Feedback }
export type InsightSummary = {
  from: string
  through: string
  counts: Record<Step, number>
  responses: Record<Feedback, number>
  languages: Partial<Record<Lang, number>>
}

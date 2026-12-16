import type { Entry } from './state'
import { commonRooms, roomName } from './roomNames'
import type { IntakeGap } from './diagnosis'

import type { visitOptions, entryOptions } from './intakeOptions'

export type Question = Exclude<IntakeGap, 'none'>
export type Intake = {
  question?: Question
  answer?: string
  availability?: (typeof visitOptions)[number]
  access?: (typeof entryOptions)[number]
}

// Don't echo unit IDs, custom room names, private notes or OCR into extra fields.
// The model picks the most useful gap in the source. The resident may already
// have supplied that information in the form after the initial classification.
export function intakeQuestion(e: Entry, office = false): Question | undefined {
  const data = e.advice ?? e.diagnosis
  if (data?.urgent || e.advice?.topic === 'deposit') return
  const room = roomName(e.room, 'en')
  const knownRoom = commonRooms('en').includes(room) || (e.advice?.area && e.advice.area !== '미상')
  const modelInQuote = !office && e.visitPrep?.trade === e.kind && !!e.visitPrep.part?.trim()
  const timing = e.advice?.pattern && e.advice.pattern !== '미상'
  const focus = data?.dispatchGap
  if (focus === 'none') return
  if (focus === 'model' && !modelInQuote) return 'model'
  if (focus === 'frequency' && !timing) return 'frequency'
  if (focus === 'extent') return 'extent'
  if (focus === 'room') return knownRoom ? undefined : 'room'
  if (focus) return
  // Manual entries and saved analyses from before the intake check.
  if (
    !modelInQuote &&
    (e.kind === 'heating' || ['washer', 'fridge', 'cooling'].includes(e.advice?.topic ?? ''))
  )
    return 'model'
  if (!knownRoom) return 'room'
  if (['leak', 'drain', 'pest'].includes(e.kind) && !timing) return 'frequency'
}

export function selectedIntake(e: Entry, value: Intake, office = false): Intake | undefined {
  const question = intakeQuestion(e, office)
  const answer = question && question === value.question ? value.answer?.trim() || undefined : undefined
  const { availability, access } = value
  if (!question && !availability && !access) return
  return { question, answer, availability, access }
}

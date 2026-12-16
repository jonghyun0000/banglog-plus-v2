import { z } from 'zod'
import {
  entryOptions,
  extentOptions,
  frequencyOptions,
  roomOptions,
  visitOptions,
} from '../src/intakeOptions.js'

// No field confers permission to enter. The bounded values can be localized on
// both sides and never mutate an appointment or a manager's dispatch decision.
const preferences = {
  availability: z.enum(visitOptions).optional(),
  access: z.enum(entryOptions).optional(),
}
export const intakeSchema = z.union([
  z.strictObject(preferences),
  z.strictObject({ ...preferences, question: z.literal('room'), answer: z.enum(roomOptions).optional() }),
  z.strictObject({
    ...preferences,
    question: z.literal('frequency'),
    answer: z.enum(frequencyOptions).optional(),
  }),
  z.strictObject({ ...preferences, question: z.literal('extent'), answer: z.enum(extentOptions).optional() }),
  z.strictObject({
    ...preferences,
    question: z.literal('model'),
    answer: z
      .string()
      .trim()
      .min(1)
      .max(48)
      .regex(/^[^\p{Cc}\u202a-\u202e\u2066-\u2069]+$/u)
      .optional(),
  }),
])

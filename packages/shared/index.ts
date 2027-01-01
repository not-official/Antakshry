import { z } from 'zod'
export const modes = ['Taste Duel', 'Genre Wars', 'Set the Scene', 'Two Truths & a Track'] as const
export const genres = ['House', 'Folk', 'Jazz', 'Synthpop', 'Lo-fi'] as const
export const settings = z
  .object({
    mode: z.enum(modes),
    rounds: z.union([z.literal(3), z.literal(5), z.literal(7)]),
    seconds: z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(150), z.literal(180)]),
    genre: z.enum(['Roulette', ...genres]),
  })
  .refine((s) => (s.mode === modes[3] ? s.seconds >= 90 : s.seconds <= 90))
export type Settings = z.infer<typeof settings>
export const profile = z.object({
  name: z.string().trim().min(1).max(18),
  avatar: z.number().int().min(0).max(5),
})
export type Player = z.infer<typeof profile>
export const action = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('hand'),
    ids: z.array(z.number().int()).min(1).max(3),
    fake: z.number().int().optional(),
  }),
  z.object({
    type: z.literal('vote'),
    pick: z.number().int(),
    predict: z.number().int().optional(),
  }),
  z.object({ type: z.enum(['ready', 'start', 'heard', 'next', 'rematch']) }),
])
export type Action = z.infer<typeof action>
export type Seat = 0 | 1
export const command = z.discriminatedUnion('event', [
  z.object({ event: z.literal('create'), player: profile, settings, partner: profile.optional() }),
  z.object({ event: z.literal('join'), code: z.string().regex(/^[A-Z2-9]{5}$/), player: profile }),
  z.object({ event: z.literal('resume'), code: z.string().length(5) }),
  z.object({
    event: z.literal('move'),
    match: z.string().max(64),
    seat: z.union([z.literal(0), z.literal(1)]),
    phase: z.number().int(),
    action,
  }),
  z.object({ event: z.literal('react'), icon: z.enum(['heart', 'fire', 'star']) }),
  z.object({ event: z.literal('leave') }),
])
export const envelope = z.object({
  token: z.string().regex(/^[a-f0-9]{48}$/),
  id: z.string().min(8).max(80),
  body: command,
})
export type Command = z.infer<typeof command>

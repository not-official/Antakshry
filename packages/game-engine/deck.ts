import type { Settings } from '../shared/index.ts'
import { genres } from '../shared/index.ts'
const prompts = [
  ['A song that sounds like freedom.', 'The first day you felt brave.'],
  ['A song that sounds like the color purple.', 'The smell of rain on dry soil.'],
  ["You're walking through an unfamiliar city at 2 AM.", 'The last bus through the hills.'],
  ["A song for someone you wish you'd met sooner.", 'A goodbye you never got to say.'],
  ['The closing scene of a movie about your life.', 'The opening shot of a heist.'],
]
export function shuffle<T>(list: T[], random: (max: number) => number) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export function deck(settings: Settings, random: (max: number) => number) {
  if (settings.mode === 'Genre Wars') {
    if (settings.genre !== 'Roulette') return Array<string>(settings.rounds).fill(settings.genre)
    const first = shuffle([...genres], random),
      second = shuffle([...genres], random)
    if (first.at(-1) === second[0]) second.push(second.shift()!)
    return first.concat(second)
  }
  if (settings.mode !== 'Set the Scene') return []
  const groups = prompts.map((p) => shuffle(p, random))
  let last: string[] | undefined
  return Array.from({ length: settings.rounds }, () => {
    const eligible = groups.filter((g) => g.length && g !== last)
    last = eligible[random(eligible.length)]
    return last.pop()!
  })
}

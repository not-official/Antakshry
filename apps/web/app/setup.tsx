import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  genres,
  modes,
  type Settings,
  type Player,
  type Command,
} from '../../../packages/shared/index.ts'
interface Props {
  pass: boolean
  player: Player
  settings: Settings
  configure: (s: Settings) => void
  send: (c: Command) => void
}
export function Setup({ pass, player, settings, configure, send }: Props) {
  const [partner, namePartner] = useState('')
  function mode(i: number) {
    configure({ ...settings, mode: modes[i], seconds: i === 3 ? 150 : 60 })
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send({
          event: 'create',
          player,
          settings,
          partner: pass ? { name: partner.trim(), avatar: (player.avatar + 1) % 6 } : undefined,
        })
      }}
    >
      <h1>{pass ? 'Pass & Play' : 'Create Room'}</h1>
      {pass && (
        <label>
          Player two
          <input
            name="partner"
            autoComplete="off"
            required
            maxLength={18}
            value={partner}
            onChange={(e) => namePartner(e.target.value)}
          />
        </label>
      )}
      <label>
        Game mode
        <select value={settings.mode} onChange={(e) => mode(e.target.selectedIndex)}>
          {modes.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {settings.mode === 'Genre Wars' && (
        <label>
          Genre
          <select
            value={settings.genre}
            onChange={(e) => configure({ ...settings, genre: e.target.value as Settings['genre'] })}
          >
            {['Roulette', ...genres].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      )}
      <fieldset>
        <legend>Rounds</legend>
        <div className="choices">
          {([3, 5, 7] as const).map((rounds) => (
            <button
              key={rounds}
              type="button"
              aria-pressed={settings.rounds === rounds}
              onClick={() => configure({ ...settings, rounds })}
            >
              {rounds}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Selection time</legend>
        <div className="choices">
          {(settings.mode === modes[3] ? ([90, 150, 180] as const) : ([30, 60, 90] as const)).map(
            (seconds) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={settings.seconds === seconds}
                onClick={() => configure({ ...settings, seconds })}
              >
                {seconds}s
              </button>
            ),
          )}
        </div>
      </fieldset>
      <button className="primary">
        <Plus />
        {pass ? 'Set up game' : 'Create Room'}
      </button>
    </form>
  )
}

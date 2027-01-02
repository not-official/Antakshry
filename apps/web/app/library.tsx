import { trackFor, songs, introduction, type Tape } from './music'
import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'
import { Cover } from './art'
import { Credit, Preview, Volume } from './audio'
export { songs, type Tape } from './music'
export type Library = { saved: number[]; tapes: Tape[]; save: (id: number) => void }
export function Tracks({
  ids,
  pick,
  chosen = [],
  library,
  tape,
}: {
  ids: number[]
  pick?: (id: number) => void
  chosen?: number[]
  library?: Library
  tape?: Tape
}) {
  return (
    <div className="tracks">
      {ids.map((id) => {
        const t = trackFor(id)
        if (!t)
          return (
            <div key={id} className="track">
              Unavailable recording
              {library?.saved.includes(id) && (
                <button onClick={() => library.save(id)}>Remove</button>
              )}
            </div>
          )
        const origin = !pick && introduction(id, tape ? [tape] : library?.tapes || [])
        const info = (
          <>
            <strong>{t.title}</strong>
            <small>
              {t.artist} {t.explicit && <b> · Explicit</b>}
            </small>
            <small>
              {t.album || t.genre || t.provider} ·{' '}
              {t.playback === 'external' ? 'External only' : 'Playable'}
            </small>
          </>
        )
        return (
          <div className={'track ' + (chosen.includes(id) ? 'chosen' : '')} key={id}>
            <Cover id={id} />
            {pick ? (
              <button
                data-track={id}
                className="info"
                aria-pressed={chosen.includes(id)}
                onClick={() => pick(id)}
              >
                {info}
              </button>
            ) : (
              <div className="info">{info}</div>
            )}
            <Preview id={id} />

            {library && (
              <button
                className="icon"
                aria-label={library.saved.includes(id) ? 'Unsave song' : 'Save song'}
                onClick={() => library.save(id)}
              >
                {library.saved.includes(id) ? <BookmarkCheck color="#C8FF3D" /> : <Bookmark />}
              </button>
            )}
            <Credit id={id} />
            {origin && <small className="introduced">{origin}</small>}
          </div>
        )
      })}
      {!ids.length && <p>No tracks here yet.</p>}
    </div>
  )
}
export function Collection({ lib }: { lib: Library }) {
  const [tab, set] = useState('Saved')
  return (
    <>
      <h1>Collection</h1>
      <Volume />
      <div className="choices">
        {['Saved', 'Mixtapes', 'Recent'].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Mixtapes' ? (
        lib.tapes.length ? (
          lib.tapes.map((t) => (
            <details key={t.match}>
              <summary>
                {t.players.map((p) => p.name).join(' × ')} · {t.scores.join('–')}
              </summary>
              <Tracks library={lib} tape={t} ids={songs(t)} />
            </details>
          ))
        ) : (
          <p>Finish a match to make your first mixtape.</p>
        )
      ) : (
        <Tracks
          library={lib}
          ids={
            tab === 'Saved'
              ? lib.saved
              : [...new Set(lib.tapes.flatMap((t) => songs(t).reverse()))].slice(0, 20)
          }
        />
      )}
    </>
  )
}

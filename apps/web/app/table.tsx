import { Discovery } from './discovery'
import { trackFor } from './music'
import { useContext, useEffect, useState } from 'react'
import { QRCodeSVG } from '@rc-component/qrcode'
import { motion } from 'framer-motion'
import { Copy, Flame, Heart, Lock, Star, X, ArrowUp } from 'lucide-react'
import type { View } from '../../../packages/game-engine/index.ts'
import type { Action } from '../../../packages/shared/index.ts'

import { Avatar, Card } from './art'
import { AudioDeck, Preview, Volume, Credit } from './audio'
import { songs, Tracks, type Library } from './library'
import type { Room } from './live'
type Move = (a: Action) => void
type Props = { v: View; act: Move }
const title = (id: number) => trackFor(id)?.title
function Lobby({ v, act }: { v: View; act: Move }) {
  const url =
    (document.querySelector<HTMLMetaElement>('meta[name="invitation"]')?.content ||
      location.origin) +
    '/?room=' +
    v.code
  const [status, set] = useState('')
  return (
    <section className="center">
      <h1>{v.settings.mode}</h1>
      <p>
        {v.settings.rounds} rounds · {v.settings.seconds}s selection{' '}
        {v.settings.mode === 'Genre Wars' && ' · ' + v.settings.genre}
      </p>
      {!v.pass && (
        <>
          <QRCodeSVG size={144} value={url} marginSize={4} />
          <div className="code" data-testid="room">
            {v.code}
          </div>
          <button
            className="link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url)
                set('Link copied')
              } catch {
                set(url)
              }
            }}
          >
            <Copy /> Copy invitation
          </button>
          <small role="status">{status}</small>
        </>
      )}
      {v.players.map((p, i) => (
        <div className="row" key={i}>
          <Avatar id={p.avatar} />
          {p.name}
          <em>{v.ready[i] ? 'Ready' : 'Waiting'}</em>
        </div>
      ))}
      {v.phase === 'LOBBY' ? (
        <p>Waiting for a friend to join…</p>
      ) : v.ready.every(Boolean) && v.seat === 0 ? (
        <button className="primary" onClick={() => act({ type: 'start' })}>
          Start game
        </button>
      ) : (
        <button className="primary" disabled={v.done} onClick={() => act({ type: 'ready' })}>
          {v.done ? 'Waiting for host…' : v.pass ? 'Both ready' : 'Ready'}
        </button>
      )}
    </section>
  )
}
function Pick({ v, act, lib }: Props & { lib: Library }) {
  const [chosen, set] = useState<number[]>([]),
    [fake, mark] = useState<number>()
  const trio = v.settings.mode === 'Two Truths & a Track'
  const valid = trio ? chosen.length === 3 && fake !== undefined : chosen.length === 1
  function choose(n: number) {
    if (!trio) {
      set([n])

      return
    }
    if (chosen.includes(n)) {
      set(chosen.filter((i) => i !== n))
      if (n === fake) mark(undefined)
    } else if (chosen.length < 3) {
      set([...chosen, n])
    }
  }
  const lock = () => {
    if (valid) act({ type: 'hand', ids: chosen, fake })
  }
  return (
    <>
      <div className="picker">
        <h2>{v.challenge || (trio ? 'Two favorites. One fake.' : 'Pick your track')}</h2>
        <Discovery
          lib={lib}
          pass={v.pass}
          genre={v.settings.mode === 'Genre Wars' ? v.challenge : ''}
          used={v.history.flatMap((r) => r.cards[v.seat] || [])}
          chosen={chosen}
          pick={choose}
        />
        <div className="confirm">
          <div className="pair selection">
            <motion.button
              key={chosen[0]}
              initial={{ y: 12, rotate: -8 }}
              animate={{ y: 0, rotate: -3 }}
              className="throw"
              aria-label="Throw selected card"
              disabled={!valid}
              drag={valid ? 'y' : false}
              dragSnapToOrigin
              onDragEnd={(_, info) => {
                if (info.offset.y < -40) lock()
              }}
              onClick={lock}
            >
              <Card id={chosen[0]} />
            </motion.button>
            <Card />
          </div>
          <div className="pickTitle">
            <strong>{chosen.length ? title(chosen[0]) : 'Your hand'}</strong>
            <small>{chosen.length ? trackFor(chosen[0])?.artist : 'Tap a track to select'}</small>
          </div>
          {trio && (
            <>
              <small>Tap three songs, then mark the fake ({chosen.length}/3)</small>
              <div className="choices">
                {chosen.map((id) => (
                  <button key={id} aria-pressed={fake === id} onClick={() => mark(id)}>
                    {title(id)}
                  </button>
                ))}
              </div>
            </>
          )}
          <button className="primary" onClick={lock} disabled={!valid}>
            <ArrowUp />
            Lock selection
          </button>
        </div>
      </div>
    </>
  )
}
function Listen({ v, act }: Props) {
  const trio = v.settings.mode === 'Two Truths & a Track'
  const ids = trio ? v.cards[1 - v.seat] : v.cards.flat()
  const audio = useContext(AudioDeck)!
  const [heard, set] = useState<number[]>([])
  useEffect(() => {
    if (audio.playing && ids.includes(audio.id) && !heard.includes(audio.id))
      set([...heard, audio.id])
  }, [audio.playing, audio.id])
  return (
    <>
      <h2>{trio ? 'Find their bluff' : 'Listen to both'}</h2>
      <Volume />
      {ids.some((id) => trackFor(id)?.playback === 'external') && (
        <p>
          External only. Open YouTube search, listen in the other tab, then confirm here. The timer
          continues.
        </p>
      )}
      <div className="pair">
        {ids.map((id) => (
          <div key={id}>
            <Card id={id} />
            <Credit id={id} />
            <div className="audio">
              <Preview id={id} />
              {trackFor(id)?.playback === 'external' && !heard.includes(id) && (
                <button className="link" onClick={() => set([...heard, id])}>
                  I listened
                </button>
              )}
              {heard.includes(id) && <em>Heard</em>}
            </div>
          </div>
        ))}
      </div>
      <button
        className="primary"
        disabled={!ids.every((id) => heard.includes(id)) && !audio.error}
        onClick={() => act({ type: 'heard' })}
      >
        {audio.error ? 'Continue without sound' : "I'm done listening"}
      </button>
    </>
  )
}
function Vote({ v, act }: Props) {
  const [pick, set] = useState<number>(),
    [predict, guess] = useState<number>()
  const trio = v.settings.mode === 'Two Truths & a Track'
  const ids = trio ? v.cards[1 - v.seat] : v.cards.flat()
  const choices = (value: number | undefined, change: (n: number) => void, art = false) => (
    <div className={art ? 'choices ballot' : 'choices'}>
      {ids.map((id) => (
        <button key={id} aria-pressed={value === id} onClick={() => change(id)}>
          {art ? <Card id={id} /> : title(id)}
        </button>
      ))}
    </div>
  )
  return (
    <>
      <h2>
        {trio
          ? 'Which one is fake?'
          : v.settings.mode === 'Set the Scene'
            ? 'Which fits the scene?'
            : 'Which do you prefer?'}
      </h2>
      {v.challenge && <p>{v.challenge}</p>}
      {choices(pick, set, true)}
      {!trio && (
        <>
          <h3>What will {v.players[1 - v.seat].name} pick?</h3>
          {choices(predict, guess)}
        </>
      )}
      <button
        className="primary"
        disabled={pick === undefined || (!trio && predict === undefined)}
        onClick={() => pick !== undefined && act({ type: 'vote', pick, predict })}
      >
        <Lock />
        {trio ? 'Lock guess' : 'Lock vote & prediction'}
      </button>
    </>
  )
}
function Results({
  v,
  act,
  lib,
  home,
  room,
}: Props & { lib: Library; home: () => void; room: Room }) {
  const final = v.phase === 'MATCH_RESULTS'
  const last = v.history.at(-1)!
  const winner =
    v.scores[0] === v.scores[1]
      ? 'Draw'
      : v.players[v.scores[0] > v.scores[1] ? 0 : 1].name + ' wins'
  const rows = final ? v.history : [last]
  return (
    <>
      <div className="center">
        <h1>{final ? winner : 'Round ' + v.round}</h1>
        <div className="score" data-testid="score">
          {v.scores.join(' – ')}
        </div>
      </div>
      {rows.map((r, i) => (
        <article key={i}>
          <b>
            {final ? 'Round ' + (i + 1) : r.reason} · +{r.points.join(' / +')}
          </b>
          {final && r.reason !== 'Played' && <small>{r.reason}</small>}
          {r.votes.map((a, j) => (
            <p key={j}>
              {v.players[j].name} {r.fakes.length ? 'guessed' : 'chose'}{' '}
              <strong>{title(a.pick)}</strong>
              {r.fakes.length
                ? ' · fake was ' + title(r.fakes[1 - j])
                : ' · predicted ' +
                  title(a.predict!) +
                  (a.predict === r.votes[1 - j].pick ? ' ✓' : ' ×')}
            </p>
          ))}
        </article>
      ))}
      {final && v.settings.mode !== 'Two Truths & a Track' && (
        <p>
          Correct predictions ·{' '}
          {v.players
            .map(
              (p, i) =>
                p.name +
                ' ' +
                v.history.filter(
                  (r) => r.votes.length && r.votes[i].predict === r.votes[1 - i].pick,
                ).length,
            )
            .join(' / ')}
        </p>
      )}
      <div className="reactions">
        {(
          [
            ['heart', Heart],
            ['fire', Flame],
            ['star', Star],
          ] as const
        ).map(([icon, Icon]) => (
          <button key={icon} aria-label={icon} onClick={() => room.send({ event: 'react', icon })}>
            <Icon />
          </button>
        ))}
      </div>
      <button
        className="primary"
        disabled={v.done}
        onClick={() => act({ type: final ? 'rematch' : 'next' })}
      >
        {v.done ? 'Waiting for friend…' : final ? 'Rematch' : 'Continue'}
      </button>
      {final && (
        <button className="link" onClick={home}>
          Return home
        </button>
      )}
      <h3>{final ? 'Match mixtape' : 'Round tracks'}</h3>
      <Tracks tape={v} ids={final ? songs(v) : [...new Set(last.cards.flat())]} library={lib} />
    </>
  )
}
function Turn({ v, act, lib }: Props & { lib: Library }) {
  const [open, set] = useState(!v.pass)
  if (!open)
    return (
      <section className="center">
        <Card />
        <h2>Pass to {v.players[v.seat].name}</h2>
        <p>Keep your move private.</p>
        <button className="primary" onClick={() => set(true)}>
          I'm {v.players[v.seat].name}
        </button>
      </section>
    )
  if (v.done)
    return (
      <section className="center">
        <Card id={v.mine?.[0]} />
        <h2>Locked in</h2>
        <p>Waiting for {v.players[1 - v.seat].name}…</p>
      </section>
    )
  return v.phase === 'SELECTING' ? <Pick v={v} act={act} lib={lib} /> : <Vote v={v} act={act} />
}
function Clock({ v, room }: { v: View; room: Room }) {
  const [now, set] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return <time>{Math.max(0, Math.ceil((v.deadline + room.time.current - now) / 1000))}s</time>
}
export function Table({
  v,
  room,
  lib,
  home,
}: {
  v: View
  room: Room
  lib: Library
  home: () => void
}) {
  const act: Move = (action) =>
    room.send({ event: 'move', action, match: v.match, seat: v.seat, phase: v.key })
  const phase = v.phase
  const Icon = room.reaction === 'fire' ? Flame : room.reaction === 'star' ? Star : Heart
  return (
    <>
      <header>
        <button
          className="icon"
          aria-label="Leave room"
          onClick={() => {
            if (confirm('Leave this table?')) home()
          }}
        >
          <X />
        </button>
        <b>{v.settings.mode}</b>
        {v.deadline > 0 ? (
          <Clock v={v} room={room} />
        ) : (
          <small>{v.pass ? 'Pass & Play' : v.code}</small>
        )}
      </header>
      {room.reaction && (
        <div className="burst">
          <Icon size={92} />
        </div>
      )}
      {phase === 'LOBBY' || phase === 'READY' ? (
        <Lobby v={v} act={act} />
      ) : (
        <>
          <div className="players">
            {v.players.map((p, i) => (
              <div key={i}>
                <Avatar id={p.avatar} />
                <span>
                  {p.name}
                  {!v.pass && v.seat === i ? ' · You' : ''}
                  {!v.pass && !v.online[i] ? ' (away)' : ''}
                </span>
                <b>{v.scores[i]}</b>
              </div>
            ))}
          </div>
          <small className="round">
            Round {v.round} / {v.settings.rounds}
          </small>
          <div key={v.key + '-' + v.seat}>
            {phase === 'ROUND_INTRO' ? (
              <div className="center">
                <h1>{v.challenge || 'Get ready'}</h1>
                <Card />
              </div>
            ) : phase === 'SELECTING' || phase === 'VOTING' ? (
              <Turn v={v} act={act} lib={lib} />
            ) : phase === 'REVEALING' ? (
              <div className="pair flip">
                {v.cards.flat().map((id, i) => (
                  <Card key={i} id={id} />
                ))}
              </div>
            ) : phase === 'LISTENING' ? (
              v.done ? (
                <h2>Waiting for your friend…</h2>
              ) : (
                <Listen v={v} act={act} />
              )
            ) : (
              <Results {...{ v, act, lib, home, room }} />
            )}
          </div>
        </>
      )}
    </>
  )
}

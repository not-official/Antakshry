'use client'
import { useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import {
  ArrowRight,
  ChevronLeft,
  Disc3,
  House,
  LibraryBig,
  UserRound,
  Users,
  Smartphone,
  KeyRound,
  ArrowUpRight,
} from 'lucide-react'
import { references, remember } from './music'
import { Setup } from './setup'
import { modes } from '../../../packages/shared/index.ts'
import type { Player, Settings } from '../../../packages/shared/index.ts'
import { Avatar, Fan, Logo } from './art'
import { AudioDeck, useDeck, Volume } from './audio'
import { Collection, type Tape } from './library'
import { useRoom } from './live'
import { Table } from './table'

const descriptions = [
  'Pick a track. Read their taste.',
  'One genre. Two contenders.',
  'Find the soundtrack to a prompt.',
  'Two favorites. One bluff.',
]
const defaults: Settings = { mode: 'Taste Duel', rounds: 3, seconds: 60, genre: 'Roulette' }
export default function App() {
  const room = useRoom(),
    deck = useDeck()
  const [screen, go] = useState('welcome'),
    [player, setPlayer] = useState<Player>({ name: '', avatar: 0 })
  const [code, enter] = useState(''),
    [settings, configure] = useState(defaults)
  const [saved, saveIds] = useState<number[]>([]),
    [tapes, store] = useState<Tape[]>([])
  const [reduce, reduceMotion] = useState(false),
    [muted, mute] = useState(false)
  const v = room.view
  const lib = {
    tapes,
    saved,
    save: (id: number) => {
      const ids = saved.includes(id) ? saved.filter((i) => i !== id) : [id, ...saved]
      saveIds(ids)
      localStorage.musicFacts = JSON.stringify(references(ids, tapes))
      localStorage.saved = JSON.stringify(ids)
    },
  }
  useEffect(() => {
    const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() || ''
    if (invite && sessionStorage.room !== invite) sessionStorage.removeItem('room')
    enter(invite)
    if (!localStorage.player)
      setPlayer((p) => ({ ...p, avatar: crypto.getRandomValues(new Uint8Array(1))[0] % 6 }))
    if (localStorage.player) {
      setPlayer(JSON.parse(localStorage.player))
      go(invite ? 'join' : 'home')
    }
    remember(JSON.parse(localStorage.musicFacts || '[]'))
    saveIds(JSON.parse(localStorage.saved || '[]'))
    store(JSON.parse(localStorage.tapes || '[]'))
    reduceMotion(localStorage.motion === 'off')
    mute(localStorage.muted === 'true')
    if (localStorage.muted === 'true') deck.setVolume(0)
    if ('serviceWorker' in navigator && window.isSecureContext)
      void navigator.serviceWorker
        .register('/sw.js')
        .catch(() => room.report('Offline support unavailable. You can still play.'))
  }, [])
  useEffect(() => {
    deck.stop()
    window.scrollTo(0, 0)
  }, [screen, v?.key, v?.seat, v?.done])
  useEffect(() => {
    if (v?.phase !== 'MATCH_RESULTS') return
    const { match, history, players, settings, scores, seat } = v
    if (tapes.some((t) => t.match === match)) return
    const next = [{ match, history, players, settings, scores, seat }, ...tapes].slice(0, 40)
    store(next)
    localStorage.musicFacts = JSON.stringify(references(saved, next))
    localStorage.tapes = JSON.stringify(next)
  }, [v, tapes])
  function nav(s: string) {
    room.report('')
    if (profile && localStorage.player) setPlayer(JSON.parse(localStorage.player))
    go(s)
    if (location.search) history.replaceState({}, '', '/')
  }
  function mode(i: number) {
    if (settings.mode !== modes[i])
      configure({ ...settings, mode: modes[i], seconds: i === 3 ? 150 : 60 })
  }
  const welcome = screen === 'welcome'
  const profile = screen === 'profile'
  const menu = ['home', 'collection', 'profile'].includes(screen)
  const pass = screen === 'pass'
  const wins = tapes.filter((t) => t.scores[t.seat] > t.scores[1 - t.seat]).length
  const modePicker = () => (
    <div className="modes">
      {modes.map((m, i) => (
        <button key={m} aria-pressed={settings.mode === m} onClick={() => mode(i)}>
          <b>0{i + 1}</b>
          <span>
            {m}
            <small>{descriptions[i]}</small>
          </span>
          <Disc3 />
        </button>
      ))}
    </div>
  )
  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      <AudioDeck.Provider value={deck}>
        <main className={(welcome && !v ? 'welcome ' : '') + (reduce ? 'reduce' : '')}>
          {!v && (
            <header>
              {!menu && !welcome && (
                <button aria-label="Back" className="icon" onClick={() => nav('home')}>
                  <ChevronLeft />
                </button>
              )}
              <Logo />
              {!welcome && (
                <button className="identity" onClick={() => nav('profile')}>
                  {player.name}
                  <Avatar id={player.avatar} />
                </button>
              )}
            </header>
          )}
          {(room.error || deck.error || !room.connected) && (
            <div className="notice" role="status">
              {room.error || deck.error || 'Connecting to the table…'}
            </div>
          )}
          {v ? (
            <Table
              v={v}
              room={room}
              lib={lib}
              home={() => {
                room.send({ event: 'leave' })
                nav('home')
                enter('')
              }}
            />
          ) : welcome || profile ? (
            <div className="onboard">
              {welcome && (
                <section>
                  <Fan />
                  <h1>
                    Your song.
                    <br />
                    <em>My move.</em>
                  </h1>
                </section>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!player.name.trim()) {
                    room.report('Enter a nickname')
                    return
                  }
                  room.report('')
                  setPlayer({ ...player, name: player.name.trim() })
                  localStorage.player = JSON.stringify({ ...player, name: player.name.trim() })
                  go(welcome && code ? 'join' : 'home')
                }}
              >
                {profile && (
                  <>
                    <h1>Profile</h1>
                    <p>
                      {tapes.length} recent matches · {wins} wins
                    </p>
                  </>
                )}
                <label>
                  Nickname
                  <input
                    name="nickname"
                    autoComplete="nickname"
                    spellCheck={false}
                    placeholder="What do friends call you?"
                    required
                    maxLength={18}
                    value={player.name}
                    onChange={(e) => setPlayer({ ...player, name: e.target.value })}
                  />
                </label>
                <fieldset>
                  <legend>Pick your avatar</legend>
                  <div className="avatars">
                    {Array.from({ length: 6 }, (_, avatar) => (
                      <button
                        type="button"
                        key={avatar}
                        aria-label={'Avatar ' + (avatar + 1)}
                        aria-pressed={avatar === player.avatar}
                        onClick={() => setPlayer({ ...player, avatar })}
                      >
                        <Avatar id={avatar} />
                      </button>
                    ))}
                  </div>
                </fieldset>
                {profile && (
                  <>
                    <Volume />
                    <label>
                      <input
                        type="checkbox"
                        checked={muted}
                        onChange={(e) => {
                          mute(e.target.checked)
                          deck.setVolume(e.target.checked ? 0 : 0.65)
                          localStorage.muted = String(e.target.checked)
                        }}
                      />{' '}
                      Start muted
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={reduce}
                        onChange={(e) => {
                          reduceMotion(e.target.checked)
                          localStorage.motion = e.target.checked ? 'off' : 'on'
                        }}
                      />{' '}
                      Reduce motion
                    </label>
                    <details>
                      <summary>Install ANTAKSHRY</summary>
                      <p>
                        On HTTPS or localhost, use Install app in Chrome or Share → Add to Home
                        Screen in Safari.
                      </p>
                    </details>
                  </>
                )}
                <button className="primary">
                  {profile ? 'Save profile' : 'Continue as guest'}
                  <ArrowRight />
                </button>
              </form>
            </div>
          ) : screen === 'home' ? (
            <div className="home">
              <Fan />
              <section>
                <button className="modeTitle" onClick={() => go('modes')}>
                  {settings.mode}
                  <ArrowUpRight />
                </button>
                <p>{descriptions[modes.indexOf(settings.mode)]}</p>
                <button className="primary" onClick={() => nav('create')}>
                  <Users />
                  Play a Friend
                  <ArrowRight />
                </button>
                <div className="choices">
                  <button
                    onClick={() => {
                      enter('')
                      nav('join')
                    }}
                  >
                    <KeyRound /> Join Room
                  </button>
                  <button onClick={() => nav('pass')}>
                    <Smartphone /> Pass & Play
                  </button>
                </div>
                <button className="link" onClick={() => go('modes')}>
                  Choose game mode <ArrowUpRight />
                </button>
                <details className="rules">
                  <summary>How to play</summary>
                  <p>
                    {settings.mode === modes[3]
                      ? 'Lock two favorites and one fake. Find their bluff for a point. Fool them for another.'
                      : 'Throw one song face down. Listen to both, vote privately and predict their vote. Earn one point if they pick yours and one for reading them correctly.'}
                  </p>
                  <p>
                    Highest total wins. Equal scores draw. Miss a timer and the player who finished
                    earns two points.
                  </p>
                </details>
              </section>
            </div>
          ) : screen === 'collection' ? (
            <Collection lib={lib} />
          ) : screen === 'modes' ? (
            <>
              <h1>Choose a mode</h1>
              {modePicker()}
              <button className="primary" onClick={() => go('home')}>
                Select mode <ArrowRight />
              </button>
            </>
          ) : screen === 'join' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                room.send({ event: 'join', player, code })
              }}
            >
              <h1>Join Room</h1>
              <label>
                Room code
                <input
                  spellCheck={false}
                  autoComplete="off"
                  name="code"
                  required
                  pattern="[A-Z2-9]{5}"
                  maxLength={5}
                  className="code"
                  placeholder="ABCDE"
                  value={code}
                  onChange={(e) => enter(e.target.value.toUpperCase().trim())}
                />
              </label>
              <button className="primary">
                Join Room <ArrowRight />
              </button>
            </form>
          ) : (
            <Setup
              pass={pass}
              player={player}
              settings={settings}
              configure={configure}
              send={room.send}
            />
          )}
          {!v && menu && (
            <nav>
              {(
                [
                  ['home', House],
                  ['collection', LibraryBig],
                  ['profile', UserRound],
                ] as const
              ).map(([s, Icon]) => (
                <button
                  key={s}
                  aria-current={screen === s ? 'page' : undefined}
                  onClick={() => nav(s)}
                >
                  <Icon />
                  {s}
                </button>
              ))}
            </nav>
          )}
        </main>
      </AudioDeck.Provider>
    </MotionConfig>
  )
}

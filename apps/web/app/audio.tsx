import { clock, external, playable, sourcePage, trackFor } from './music'
import { ExternalLink, LoaderCircle } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2 } from 'lucide-react'

// Render four bars of original instrumental audio into one reusable buffer.
function synth(ctx: AudioContext, id: number) {
  const rate = ctx.sampleRate
  const genre = id % 5
  const step = 15 / ([122, 94, 110, 104, 78][genre] + (id % 9))
  const buffer = ctx.createBuffer(1, Math.floor(rate * step * 64), rate)
  const out = buffer.getChannelData(0)
  const scale = id % 2 ? [0, 2, 3, 7, 10, 12, 14, 15] : [0, 2, 4, 7, 9, 12, 14, 16]
  const root = 110 * 2 ** ((id % 12) / 12)
  const sin = (n: number) => Math.sin(2 * Math.PI * n)
  let seed = id + 1
  function tone(start: number, hz: number, length: number, amp: number, kind = 'note') {
    const at = Math.floor(start * rate)
    for (let i = 0; i < length * rate && at + i < out.length; i++) {
      const t = i / rate
      let signal = sin(hz * t) + 0.22 * sin(hz * 2 * t) + 0.11 * sin(hz * (genre + 3) * t)
      if (kind === 'kick') signal = sin(49 * t + 2.5 * (1 - Math.exp(-40 * t)))
      if (kind === 'hat') {
        seed = (seed * 16807) % 2147483647
        signal = seed / 1073741824 - 1
      }
      out[at + i] += signal * amp * Math.min(1, t * 180) * Math.exp((-5 * t) / length)
    }
  }
  for (let n = 0; n < 64; n++) {
    const time = n * step + (n % 2 && genre === 2 ? 0.025 : 0)
    const chord = [0, 3, 1, 4][(Math.floor(n / 16) + id) % 4]
    const note = (degree: number) => root * 2 ** (scale[degree % 8] / 12)
    if (n % 8 === 0) {
      tone(time, note(chord) / 2, step * 9, 0.25)
      for (const d of [0, 2, 3]) tone(time, note(chord + d), step * 12, 0.084)
    }
    if (n % (genre === 0 ? 4 : 8) === 0) tone(time, 0, 0.35, 0.38, 'kick')
    if (n % 4 === 2 || n % 8 === 4) tone(time, 0, n % 8 === 4 ? 0.16 : 0.06, 0.095, 'hat')
    if ((n * 7 + id) % 11 < (genre === 4 ? 2 : 4))
      tone(time, note((n * (1 + (id % 3)) + chord + id) % 8) * 2, step * (genre + 3), 0.16)
  }
  return buffer
}
export function useDeck() {
  const request = useRef(0)
  const media = useRef<HTMLAudioElement | null>(null)
  const [duration, length] = useState(0),
    [loading, busy] = useState(false)
  const ctx = useRef<AudioContext | null>(null),
    source = useRef<AudioBufferSourceNode | null>(null),
    gain = useRef<GainNode | null>(null)
  const [id, setId] = useState(-1),
    [progress, setProgress] = useState(0),
    [playing, setPlaying] = useState(false),
    [volume, change] = useState(0.65),
    [error, setError] = useState('')
  function stop() {
    request.current++
    const el = media.current
    media.current = null
    if (el) {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
    busy(false)
    length(0)
    setError('')
    source.current?.stop()
    source.current = null
    setPlaying(false)
    setId(-1)
    setProgress(0)
  }
  async function remote(track: number, ref: string) {
    if (track === id && media.current) {
      const el = media.current
      if (!el.paused) {
        el.pause()
        return
      }
      try {
        await el.play()
      } catch {
        if (media.current === el) fail()
      }
      return
    }
    stop()
    const el = new Audio()
    media.current = el
    setId(track)
    busy(true)
    el.volume = volume
    el.onplaying = () => {
      if (media.current === el) {
        busy(false)
        setPlaying(true)
      }
    }
    el.onwaiting = () => {
      if (media.current === el) busy(true)
    }
    el.onpause = () => {
      if (media.current === el) {
        busy(false)
        setPlaying(false)
      }
    }
    el.ontimeupdate = () => {
      if (media.current === el && Number.isFinite(el.duration) && el.duration > 0) {
        length(el.duration)
        setProgress(el.currentTime / el.duration)
      }
    }
    el.onended = () => {
      if (media.current === el) stop()
    }
    el.onerror = () => {
      if (media.current === el) fail()
    }
    el.src = '/api/music/audio?id=' + encodeURIComponent(ref)
    try {
      await el.play()
    } catch {
      if (media.current === el) fail()
    }
  }
  function fail() {
    stop()
    setError('Audio unavailable. Tap play to retry.')
  }
  useEffect(() => {
    if (!loading) return
    const t = setTimeout(fail, 15000)
    return () => clearTimeout(t)
  }, [loading, id])
  async function play(track: number) {
    const t = trackFor(track)
    if (!t) return
    if (playable(t)) return remote(track, t.providerId)
    if (t.provider !== 'demo') return
    if (media.current) stop()
    try {
      const ticket = ++request.current
      const ac = (ctx.current ??= new AudioContext())
      if (track === id && playing) {
        await ac.suspend()
        if (ticket === request.current) setPlaying(false)
        return
      }
      await ac.resume()
      if (ticket !== request.current) return
      if (track !== id || !source.current) {
        stop()
        const node = ac.createBufferSource()
        node.buffer = synth(ac, track)
        length(node.buffer.duration)
        node.loop = true
        const level = ac.createGain()
        level.gain.value = volume
        node.connect(level).connect(ac.destination)
        gain.current = level
        source.current = node
        const start = ac.currentTime
        node.start()
        const timer = setInterval(() => {
          if (source.current !== node) clearInterval(timer)
          else setProgress(((ac.currentTime - start) / node.buffer!.duration) % 1)
        }, 150)
        setId(track)
      }
      setPlaying(true)
      setError('')
    } catch {
      fail()
    }
  }
  function setVolume(v: number) {
    change(v)
    if (media.current) media.current.volume = v
    if (gain.current) gain.current.gain.value = v
  }
  useEffect(() => {
    const pause = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', pause)
    return () => document.removeEventListener('visibilitychange', pause)
  }, [])
  useEffect(
    () => () => {
      media.current?.pause()
      request.current++
      source.current = null
      void ctx.current?.close()
    },
    [],
  )
  return { id, loading, duration, playing, progress, play, stop, volume, setVolume, error }
}
export const AudioDeck = createContext<ReturnType<typeof useDeck> | null>(null)
export function Preview({ id }: { id: number }) {
  const deck = useContext(AudioDeck)!
  const active = deck.id === id
  const track = trackFor(id)
  if (!track) return <small>Unavailable</small>
  if (track.playback === 'external')
    return (
      <a
        className="outside"
        target="_blank"
        rel="noreferrer"
        aria-label={'Find ' + track.title + ' on YouTube'}
        href={external(track)}
      >
        <ExternalLink size={17} /> YouTube
      </a>
    )
  return (
    <button
      className="preview"
      aria-label={active && deck.playing ? 'Pause sample' : 'Play sample'}
      onClick={() => deck.play(id)}
      style={{
        background: active ? `conic-gradient(#c8ff3d ${deck.progress}turn,#38383f 0)` : undefined,
      }}
    >
      <span>
        {active && deck.loading ? (
          <LoaderCircle className="spinner" />
        ) : active && deck.playing ? (
          <Pause />
        ) : (
          <Play />
        )}
      </span>
    </button>
  )
}
export function Credit({ id }: { id: number }) {
  const t = trackFor(id)
  if (!t || t.provider === 'demo') return null
  return (
    <small className="credit">
      <a target="_blank" rel="noreferrer" href={sourcePage(t)}>
        {t.provider === 'commons' ? t.artist : t.license.attribution}
      </a>{' '}
      ·{' '}
      <a target="_blank" rel="noreferrer" href="https://creativecommons.org/publicdomain/zero/1.0/">
        {t.license.name}
      </a>
    </small>
  )
}
export function Volume() {
  const deck = useContext(AudioDeck)!
  return (
    <label className="volume">
      {deck.id >= 0 && (
        <small aria-live="off">
          {deck.loading
            ? 'Loading…'
            : clock(deck.duration * deck.progress) +
              ' / −' +
              clock(deck.duration * (1 - deck.progress))}
        </small>
      )}
      <Volume2 size={17} />
      <input
        aria-label="Volume"
        type="range"
        min="0"
        max="1"
        step=".05"
        value={deck.volume}
        onChange={(e) => deck.setVolume(+e.target.value)}
      />
    </label>
  )
}

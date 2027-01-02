import { remember } from './music'
import { useEffect, useRef, useState } from 'react'
import type { View } from '../../../packages/game-engine/index.ts'
import type { Command } from '../../../packages/shared/index.ts'
type SocketIO = {
  on: (event: string, listener: (data: unknown) => void) => void
  emit: (event: string, data: unknown) => void
  disconnect: () => void
}
function transport() {
  const io = (window as Window & { io?: (opts: object) => SocketIO }).io
  if (!io)
    return new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/live',
    )
  const socket = io({ transports: ['websocket'], reconnection: false })
  const adapter = {
    readyState: 0,
    onopen: () => {},
    onclose: () => {},
    onmessage: (_e: { data: string }) => {},
    close: () => socket.disconnect(),
    send: (data: string) => socket.emit('command', JSON.parse(data)),
  }
  socket.on('connect', () => {
    adapter.readyState = 1
    adapter.onopen()
  })
  socket.on('state', (data) => adapter.onmessage({ data: JSON.stringify(data) }))
  const lost = () => {
    adapter.readyState = 3
    adapter.onclose()
  }
  socket.on('disconnect', lost)
  socket.on('connect_error', lost)
  return adapter
}
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
export function useRoom() {
  const [view, set] = useState<View>(),
    [connected, online] = useState(false),
    [error, report] = useState(''),
    [reaction, react] = useState('')
  const socket = useRef<ReturnType<typeof transport> | null>(null)
  const time = useRef(0)
  function send(body: Command) {
    report('')
    if (socket.current?.readyState !== 1) {
      report('Reconnecting… Try again shortly.')
      return
    }
    socket.current.send(JSON.stringify({ body, id: uid(), token: localStorage.atkSeat }))
  }
  useEffect(() => {
    localStorage.atkSeat ||= uid()
    let closed = false
    let timer: number
    function connect() {
      if (closed) return
      const ws = transport()
      socket.current = ws
      ws.onopen = () => {
        if (closed) return
        online(true)
        report('')
        if (sessionStorage.room) send({ event: 'resume', code: sessionStorage.room })
      }
      ws.onmessage = (e: { data: string }) => {
        if (closed) return
        const packet = JSON.parse(e.data)
        if (packet.view) {
          report('')
          remember(packet.music ?? [])
          const v: View = packet.view
          time.current = Date.now() - v.now
          sessionStorage.room = v.code
          set(v)
        }
        if (packet.closed !== undefined) {
          sessionStorage.removeItem('room')
          set(undefined)
          report(packet.closed)
        } else if (packet.error) report(packet.error)
        if (packet.reaction) {
          react(packet.reaction)
          clearTimeout(timer)
          timer = window.setTimeout(() => react(''), 1600)
        }
      }
      ws.onclose = () => {
        if (!closed) {
          online(false)
          setTimeout(connect, 900)
        }
      }
    }
    connect()
    const resume = () => {
      if (!document.hidden && sessionStorage.room && socket.current?.readyState === 1)
        send({ event: 'resume', code: sessionStorage.room })
    }
    document.addEventListener('visibilitychange', resume)
    return () => {
      closed = true
      socket.current?.close()
      document.removeEventListener('visibilitychange', resume)
      clearTimeout(timer)
    }
  }, [])
  return { view, send, connected, error, report, reaction, time }
}
export type Room = ReturnType<typeof useRoom>

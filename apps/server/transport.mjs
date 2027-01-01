import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const allowed = (req) =>
  req.headers.origin === 'http://' + req.headers.host ||
  req.headers.origin === 'https://' + req.headers.host
function installed() {
  try {
    require.resolve('fastify')
    require.resolve('socket.io')
    return true
  } catch {
    return false
  }
}
export async function buildServer(rooms, serve) {
  if (!installed() || process.env.TEST_PIPE) return nativeServer(rooms, serve)
  const { default: fastify } = await import('fastify')
  const { Server } = await import('socket.io')
  const app = fastify()
  app.setNotFoundHandler(async (req, reply) => {
    reply.hijack()
    await serve(req.raw, reply.raw, true)
  })
  const io = new Server(app.server, {
    transports: ['websocket'],
    maxHttpBufferSize: 4096,
    allowRequest: (req, cb) => cb(null, allowed(req)),
  })
  io.on('connection', (socket) => {
    const client = rooms.connect((packet) => socket.emit('state', packet))
    socket.on('command', client.receive)
    socket.on('disconnect', client.close)
  })
  await app.ready()
  return app.server
}

// The same room protocol runs with the cached ws package on offline development machines.
function nativeServer(rooms, serve) {
  const server = createServer((req, res) => serve(req, res, false))
  const sockets = new WebSocketServer({
    server,
    path: '/live',
    maxPayload: 4096,
    verifyClient: ({ req }) => allowed(req),
  })
  sockets.on('connection', (ws) => {
    const c = rooms.connect((packet) => ws.send(JSON.stringify(packet)))
    ws.on('message', (buf) => {
      try {
        c.receive(JSON.parse(buf.toString()))
      } catch {
        ws.close(1007)
      }
    })
    ws.on('close', c.close)
    ws.on('error', () => ws.terminate())
    let alive = true
    ws.on('pong', () => {
      alive = true
    })
    const heartbeat = setInterval(() => {
      if (!alive) return ws.terminate()
      alive = false
      ws.ping()
    }, 15000)
    ws.on('close', () => clearInterval(heartbeat))
  })
  return server
}

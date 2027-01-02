import { musicRequest } from './music.ts'
import { buildServer } from './transport.mjs'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { spawnSync } from 'node:child_process'

import { networkInterfaces } from 'node:os'
import { createRooms } from './rooms.ts'

const lan = Object.values(networkInterfaces())
  .flat()
  .find(
    (net) =>
      net.family === 'IPv4' &&
      !net.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(net.address),
  )?.address
const port = Number(process.env.PORT || 3000)
const root = resolve('apps/web/out')
if (!existsSync(root + '/index.html') || process.argv.includes('--build')) {
  const result = spawnSync(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'build', 'apps/web', '--webpack'],
    { stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } },
  )
  if (result.status !== 0) process.exit(1)
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
const rooms = createRooms()
const server = await buildServer(rooms, async (req, res, useSocketIO) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.startsWith('/api/music')) return musicRequest(req, res, url)
    const file = url.pathname === '/' ? '/index.html' : url.pathname
    if (!/^\/[\w./-]+$/.test(file) || file.includes('..') || !mime[extname(file)]) throw Error()
    let data = await readFile(root + file)
    if (file === '/index.html') {
      const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)
      const invite =
        lan && local ? '<meta name="invitation" content="http://' + lan + ':' + port + '">' : ''
      const io = useSocketIO ? '<script src="/socket.io/socket.io.js"></script>' : ''
      data = data.toString().replace('<head>', '<head>' + invite + io)
    }
    res.writeHead(200, { 'Content-Type': mime[extname(file)], 'Cache-Control': 'no-cache' })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
setInterval(rooms.tick, 150)
if (process.env.TEST_PIPE) server.listen(process.env.TEST_PIPE, () => console.log('Test IPC ready'))
else
  server.listen(port, '0.0.0.0', () =>
    console.log('ANTAKSHRY http://localhost:' + port, lan ? 'LAN http://' + lan + ':' + port : ''),
  )

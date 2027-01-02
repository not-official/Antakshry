import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import http from 'node:http'
import net from 'node:net'
import WebSocket from 'ws'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const live = process.env.LIVE_MUSIC === '1'
const isolated = process.env.TEST_ISOLATED === '1'
const base = 'http://127.0.0.1:3439'
const pipe =
  process.platform === 'win32'
    ? '\\\\.\\pipe\\antakshry-' + process.pid
    : '/tmp/antakshry-' + process.pid + '.sock'
let server, browser
async function newPage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  })
  if (isolated) {
    // Offline Windows runner blocks all TCP, including loopback. Serve the actual export and room handler through Playwright.
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const path = url.pathname + url.search
      http.get({ socketPath: pipe, path }, (res) => {
        const chunks = []
        res.on('data', (b) => chunks.push(b))
        res.on('end', () =>
          route.fulfill({
            status: res.statusCode,
            body: Buffer.concat(chunks),
            contentType: res.headers['content-type'] || 'text/plain',
          }),
        )
      })
    })
    await context.routeWebSocket('**/live', (ws) => {
      const peer = new WebSocket(base.replace('http:', 'ws:') + '/live', {
        origin: base,
        createConnection: () => net.connect(pipe),
      })
      const queue = []
      peer.on('open', () => queue.forEach((m) => peer.send(m)))
      peer.on('message', (data) => ws.send(data.toString()))
      peer.on('close', () => ws.close())
      peer.on('error', () => ws.close())
      ws.onMessage((msg) => (peer.readyState === 1 ? peer.send(msg) : queue.push(msg)))
      ws.onClose(() => peer.close())
    })
  }
  const p = await context.newPage()
  p.setDefaultTimeout(9500)
  p.on('pageerror', (err) => console.error(err.message))
  await p.addInitScript(() => {
    const sockets = []
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        sockets.push(this)
      }
    }
    window.disconnect = () => sockets.at(-1).close()
  })
  await p.goto(base)
  return p
}
const click = (p, text) => p.getByRole('button', { name: text, exact: true }).click()
const visible = (p, text) => p.getByText(text, { exact: true }).first().waitFor()
async function capture(p, name) {
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'horizontal overflow ' + name,
  )
}
async function guest(p, name) {
  await p.getByLabel('Nickname').fill(name)
  await click(p, 'Continue as guest')
  await visible(p, 'Play a Friend')
}
async function select(p, n) {
  await p.locator('.picker').waitFor()
  if (await p.locator('.sources').count()) await click(p, 'Demos')
  await p.locator('[data-track="' + n + '"]').click()
  await click(p, 'Lock selection')
}
async function discover(p, seat) {
  await click(p, 'Open audio')
  await p.getByLabel('Find a song').fill(live ? 'music' : seat ? 'beta' : 'alpha')
  if (live)
    for (let i = 0; i < 3; i++) {
      await p.locator('.track,.discovery [role=alert]').first().waitFor({ timeout: 20000 })
      if (await p.locator('.track').count()) break
      await click(p, 'Retry search')
      await p.waitForTimeout(1000)
    }
  const row = p.locator('.track').nth(seat)
  await row.waitFor({ timeout: 18000 })
  if (!live) {
    await p.getByLabel('Find a song').fill(seat ? 'beta ' : 'alpha ')
    await row.waitFor()
  }
  await row.locator('.preview').click()
  await p.getByLabel('Pause sample').waitFor({ timeout: 15000 })
  await p.waitForFunction(
    () =>
      document.querySelector('.volume small')?.innerText.startsWith('0:0') &&
      !document.querySelector('.volume small')?.innerText.startsWith('0:00'),
  )
  await row.locator('.preview').click()
  await row.getByLabel('Play sample').waitFor()
  await row.locator('.info').click()
  const name = await row.locator('strong').innerText()
  if (!seat) await capture(p, 'discovery')
  console.log('Private preview verified', name)
  return name
}
async function listen(p) {
  const plays = p.locator('.preview')
  await plays.first().click()
  await p.getByLabel('Pause sample').waitFor()
  await p.waitForFunction(() => {
    const match = document.querySelector('.preview')?.style.background.match(/([\d.]+)(turn|deg)/)
    return match && Number(match[1]) > 0
  })
  await plays.nth(1).click()
  await click(p, "I'm done listening")
}
async function vote(p, index, prediction) {
  const group = p.locator('.choices')
  await group.first().locator('button').nth(index).click()
  await group.last().locator('button').nth(prediction).click()
  await click(p, 'Lock vote & prediction')
}
async function variant(mode) {
  const p = await newPage()
  await guest(p, 'Alice')
  await click(p, 'Pass & Play')
  await p.getByLabel('Player two').fill('Robin')
  await p.getByLabel('Game mode').selectOption({ label: mode })
  const genre = mode === 'Genre Wars',
    trio = mode === 'Two Truths & a Track'
  if (genre) await p.getByRole('combobox').nth(1).selectOption('Folk')
  await click(p, 'Set up game')
  await click(p, 'Both ready')
  await click(p, 'Start game')
  for (let round = 0; round < 3; round++) {
    const names = ['Alice', 'Robin']
    for (let seat = 0; seat < 2; seat++) {
      await click(p, "I'm " + names[seat])
      const index = 2 * round + seat
      if (trio) {
        await click(p, 'Demos')
        for (const n of [0, 1, 2]) await p.locator('[data-track="' + (index * 3 + n) + '"]').click()
        await p.locator('.choices button').first().click()
        await click(p, 'Lock selection')
      } else await select(p, genre ? 1 + index * 5 : index)
    }
    if (trio) {
      for (let j = 0; j < 3; j++) {
        await p.locator('.preview').nth(j).click()
        await p.getByText('Heard', { exact: true }).nth(j).waitFor()
      }
      await click(p, "I'm done listening")
    } else await listen(p)
    for (const name of names) {
      await click(p, "I'm " + name)
      if (trio) {
        await p.locator('.ballot button').first().click()
        await click(p, 'Lock guess')
      } else await vote(p, 0, 0)
    }
    await p.getByTestId('score').waitFor()
    await click(p, 'Continue')
  }
  await visible(p, 'Match mixtape')
  assert.equal(await p.locator('.track').count(), trio ? 18 : 6)
  console.log(mode, 'three rounds complete')
  await p.context().close()
}
async function run() {
  const a = await newPage(),
    b = await newPage()
  await a.getByLabel('Nickname').waitFor()
  for (const [width, height] of [
    [320, 700],
    [360, 800],
    [390, 844],
    [430, 932],
    [1440, 900],
  ]) {
    await a.setViewportSize({ width, height })
    await capture(a, 'welcome-' + width)
  }
  await a.setViewportSize({ width: 390, height: 844 })
  await guest(a, 'Ada')
  await guest(b, 'Ravi')
  await capture(a, 'home')
  await click(a, 'Play a Friend')
  await click(a, 'Create Room')
  const code = await a.getByTestId('room').textContent()
  assert.match(code, /^[A-Z2-9]{5}$/)
  await click(b, 'Join Room')
  await b.getByLabel('Room code').fill('ZZZZZ')
  await click(b, 'Join Room')
  await visible(b, 'Room not found or expired')
  await b.getByLabel('Room code').fill(code)
  await click(b, 'Join Room')
  await click(b, 'Ready')
  await click(a, 'Ready')
  await click(a, 'Start game')
  const names = await Promise.all([discover(a, 0), discover(b, 1)])
  assert.notEqual(names[0], names[1])
  for (let i = 0; i < 3; i++) {
    const n = i * 2
    if (i === 0) await click(a, 'Lock selection')
    else await select(a, n)
    await visible(a, 'Locked in')
    if (i === 0) {
      await a.evaluate(() => window.disconnect())
      await visible(b, 'Ada (away)')
      await b.getByText('Ada (away)').waitFor({ state: 'hidden' })
      await a.reload()
      await visible(a, 'Locked in')
      await capture(b, 'pick')
    }
    if (i === 0) {
      if (!live) assert.equal(await b.getByText(names[0], { exact: true }).count(), 0)
      await click(b, 'Lock selection')
    } else await select(b, n + 1)
    await visible(a, 'Listen to both')
    await visible(b, 'Listen to both')
    if (!i) {
      for (const p of [a, b])
        assert.deepEqual(await p.locator('.pair .card strong').allInnerTexts(), names)
      await capture(a, 'listen')
    }
    await listen(a)
    await listen(b)
    if (!i) await capture(a, 'ballot')
    await vote(a, 0, 0)
    await visible(a, 'Locked in')
    assert.equal(await b.locator('article').count(), 0)
    await vote(b, 0, 1)
    for (const p of [a, b]) {
      await p.getByTestId('score').waitFor()
      assert.equal(await p.getByTestId('score').innerText(), (i + 1) * 2 + ' – 0')
    }
    if (!i) await capture(a, 'round')
    await click(a, 'Continue')
    await click(b, 'Continue')
    console.log('Round', i + 1, 'verified')
  }
  for (const p of [a, b]) {
    await visible(p, 'Ada wins')
    await visible(p, 'Match mixtape')
    assert.equal(await p.getByTestId('score').innerText(), '6 – 0')
    assert.equal(await p.locator('.track').count(), 6)
    assert.deepEqual((await p.locator('.track strong').allInnerTexts()).slice(0, 2), names)
  }
  await a.getByLabel('Save song', { exact: true }).nth(1).click()
  await a.reload()
  await a.getByLabel('Unsave song').waitFor()
  await capture(a, 'results')
  assert.ok(await a.evaluate(() => !localStorage.musicFacts.includes('upload.wikimedia.org')))
  await a.evaluate(() => sessionStorage.removeItem('room'))
  await a.reload()
  await a.getByRole('button', { name: /^collection$/i }).click()
  await visible(a, names[1])
  await visible(a, 'Ravi · Taste Duel · Round 1')
  await a.evaluate((code) => {
    sessionStorage.room = code
  }, code)
  await a.reload()
  await visible(a, 'Match mixtape')
  await click(a, 'Rematch')
  await click(b, 'Rematch')
  await click(a, 'Ready')
  await click(b, 'Ready')
  await visible(a, 'Start game')
  console.log('Rematch, saved discovery and recovery verified')
  if (live) return
  const c = await newPage()
  await guest(c, 'One')
  await click(c, 'Pass & Play')
  await c.getByLabel('Player two').fill('Two')
  await click(c, 'Set up game')
  await click(c, 'Both ready')
  await click(c, 'Start game')
  await click(c, "I'm One")
  await select(c, 0)
  await visible(c, 'Pass to Two')
  assert.equal(await c.getByText('Night Bus').count(), 0)
  await click(c, "I'm Two")
  await select(c, 1)
  await listen(c)
  await click(c, "I'm One")
  await vote(c, 0, 1)
  await click(c, "I'm Two")
  await vote(c, 1, 0)
  await c.getByTestId('score').waitFor()
  assert.equal(await c.getByTestId('score').innerText(), '1 – 1')
  console.log('Pass & Play handoffs and draw verified')
}
try {
  await mkdir('test-results', { recursive: true })
  {
    server = spawn(
      process.execPath,
      [...(live ? [] : ['--import', './tests/music-fixture.mjs']), 'apps/server/start.mjs'],
      {
        env: { ...process.env, PORT: '3439', TEST_PIPE: isolated ? pipe : '' },
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    )
    await once(server.stdout, 'data')
  }
  browser = await chromium.launch(
    process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
  )
  await run()
  if (!live) await Promise.all(['Genre Wars', 'Set the Scene', 'Two Truths & a Track'].map(variant))
} finally {
  await browser?.close()
  server?.kill()
}

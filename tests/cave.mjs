// Only browser input drives the game. Inspect incoming Socket.IO frames for
// server-side assertions, including what each player can see at the lectern.
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { site, bells, nearSite } from '../shared/tide.ts'
import { spot } from '../shared/world.ts'
import { setTimeout as sleep } from 'node:timers/promises'
const dir = mkdtempSync(join(tmpdir(), 'island-tide-'))
mkdirSync('work', { recursive: true })
let proc,
  port = 0
async function start() {
  proc = spawn(process.execPath, ['server/main.ts'], {
    env: { ...process.env, PORT: String(port), DATA_DIR: dir },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const [msg] = await once(proc.stdout, 'data')
  port = Number(String(msg).match(/port: (\d+)/)[1])
}
async function stop() {
  if (proc?.exitCode === null) {
    proc.kill()
    await once(proc, 'exit')
  }
}
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const browser = await engine.launch(
  engine === chromium
    ? { executablePath: process.env.CHROMIUM || '/usr/bin/chromium' }
    : {},
)
const clients = [],
  errors = []
const state = [],
  melody = [],
  online = []
async function until(check, label, ms = 14000) {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > ms)
      throw Error(
        label +
          ' timed out ' +
          JSON.stringify({ state: state[0], melody, errors }),
      )
    await sleep(45)
  }
}
async function shot(name, i = 0) {
  const page = clients[i]
  await page.waitForTimeout(360)
  await page.screenshot({ path: 'work/' + name + '.png' })
}
async function go(i, id, condition) {
  const pos = site(id) || spot(id)
  const page = clients[i],
    size = page.viewportSize()
  await page.touchscreen.tap(
    Math.round((pos.x * size.width) / 480),
    Math.round(((pos.y - 4) * size.height) / 300),
  )
  if (condition) await until(() => condition(state[i], state[i].people[i]), id)
}
async function both(id, z) {
  await Promise.all([0, 1].map((i) => go(i, id, (_, p) => p.zone === z)))
}
try {
  await start()
  for (let i = 0; i < 2; i++) {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: i ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    })
    clients.push(page)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('websocket', (ws) =>
      ws.on('framereceived', (e) => {
        const raw = String(e.payload)
        if (raw.startsWith('42["world"')) {
          const [, s, o, m] = JSON.parse(raw.slice(2))
          state[i] = s
          online[i] = o
          melody[i] = m
        }
      }),
    )
    page.setDefaultTimeout(12000)
    await page.goto('http://127.0.0.1:' + port)
  }
  const [a, b] = clients
  await a.tap('[data-do=create]')
  await a.tap('[data-do=enter]')
  await until(() => state[0], 'create')
  await b.tap('[data-do=join]')
  await b.fill('#code', state[0].code)
  await b.tap('[data-do=enter]')
  await until(() => state[1] && online[0][1], 'join')
  await a.tap('#task')
  await a.waitForSelector('h2:text("航海手记")')
  await shot('guide02')
  await a.tap('[data-do="go:plot0"]')
  await until(() => state[0].tide.done.includes('q0'), 'tutorial harvest')
  await go(1, 'fish', (_, p) => p.bite > 0)
  await b.waitForSelector('#use:text("收竿")')
  await b.tap('#use')
  await until(() => state[0].tide.done.includes('q1'), 'catch fish')
  await go(0, 'store')
  await a.tap('[data-do="give:0"]')
  await until(() => state[1].tide.done.includes('q2'), 'deposit')
  await a.tap('#close')
  async function cook(special = false) {
    const served = state[0].served
    await go(0, 'kitchen')
    if (special) {
      await a.tap('[data-do=special]')
      await a.waitForSelector('strong:text("星虾焗蜜菇")')
    }
    await a.tap('[data-do=start]')
    await a.waitForSelector('#needle')
    for (let j = 0; j < 10 && state[0].served === served; j++) {
      await until(() => {
        const s = state[0],
          c = s.people[0].cook
        return (
          s.served !== served ||
          (c && Math.abs(((s.time - c.start) % 900) - 390) < 80)
        )
      }, 'needle')
      if (state[0].served === served) await a.tap('[data-do=hit]')
      await sleep(370)
    }
    await until(() => state[1].served === served + 1, 'cooked')
    await a.tap('#close')
  }
  await cook()
  await shot('harbor02')
  console.log(
    'Two touch clients completed guided harvest, fishing, warehouse and kitchen',
  )
  await both('gate', 1)
  await go(0, 'glint', (s) => s.tide.secret)
  await go(0, 'cache', (s) => s.tide.found)
  await go(0, 'sun', (_, p) => nearSite(p, 'sun', 5))
  await shot('falls02')
  await go(1, 'luna', (s) => s.tide.done.includes('q5'))
  assert.equal(state[1].tide.sand, 5)
  await both('west', 2)
  await go(1, 'pack', (s) => s.tide.net === 1)
  await b.tap('#bag')
  await b.tap('[data-do=net]')
  await until(() => state[0].tide.net === 2, 'net')
  await b.tap('#close')
  await go(0, 'morel', (_, p) => p.bag.morel === 1)
  await go(1, 'receive', (_, p) => nearSite(p, 'receive', 4))
  await go(0, 'spark', (s) => s.tide.relay === 0)
  await go(0, 'pass', (s) => s.tide.relay === 1 && s.tide.passed)
  await shot('relay02', 1)
  await go(1, 'bud', (s) => s.tide.done.includes('q6'))
  console.log('Hidden cache, twin seals, gear upgrade, mushroom, relay passed')
  await both('back2', 1)
  await go(0, 'shrimp', (_, p) => nearSite(p, 'shrimp', 5))
  await sleep(250)
  if (!state[0].people[0].bag.shrimp) {
    await a.waitForSelector('#use:text("捕捉")')
    await a.tap('#use')
  }
  await until(() => state[0].people[0].bag.shrimp === 2, 'net catch')
  await both('east', 3)
  await go(1, 'moth', (s) => s.tide.rare)
  await go(0, 'reader', () => !!melody[0])
  const seq = melody[0].split(' · ')
  assert.equal(seq.length, 4)
  assert.equal(melody[1], '')
  assert.deepEqual(state[1].tide.score, [])
  await shot('song02')
  for (const [j, n] of seq.entries()) {
    await go(1, 'note' + bells.indexOf(n), (s) =>
      j === 3 ? s.tide.done.includes('q7') : s.tide.notes === j + 1,
    )
  }
  console.log('Timed prawn, rare moth, private score and four notes passed')
  await both('back3', 1)
  await both('north', 4)
  const before = state[0].coins
  await go(0, 'heartwood', (_, p) => nearSite(p, 'heartwood', 4))
  assert.equal(state[0].tide.claimed, false)
  await go(1, 'heartwood', (s) => s.tide.claimed)
  await until(() => state[0].coins === before + 100, 'shared chest')
  await shot('heart02')
  await both('return', 0)
  await go(1, 'home')
  await b.tap('[data-do=lantern]')
  await until(() => state[0].tide.lantern, 'lantern')
  await b.tap('#close')
  await cook(true)
  const { coins, tide, store, code } = state[0]
  assert.equal(tide.done.length, 10)
  assert.equal(tide.sand, 8)
  assert.equal(store.shrimp, 2)
  assert.equal(store.morel, 2)
  assert.equal(state[0].people[0].bag.shrimp, 1)
  assert.equal(state[0].people[0].bag.morel, 0)
  assert.ok(coins >= before + 218)
  await Promise.all(clients.map((p) => p.goto('about:blank')))
  await stop()
  state.length = 0
  await start()
  for (const page of clients) {
    await page.goto('http://127.0.0.1:' + port)
    await page.tap('[data-do=resume]')
  }
  await until(() => state[0] && state[1] && online[0][1], 'rejoin')
  for (const s of state) {
    assert.equal(s.code, code)
    assert.equal(s.coins, coins)
    assert.deepEqual(s.store, store)
    assert.equal(s.tide.claimed, true)
    assert.equal(s.tide.net, 2)
    assert.equal(s.tide.rare, true)
    assert.equal(s.tide.done.length, 10)
    assert.equal(s.tide.lantern, true)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Joint chest, home lamp, special dish, 10/10 and dual SQLite restart passed',
  )
} catch (e) {
  await Promise.allSettled(
    clients.map((p, i) => p.screenshot({ path: 'work/fail' + i + '.png' })),
  )
  throw e
} finally {
  await browser.close()
  await stop()
  rmSync(dir, { recursive: true, force: true })
}

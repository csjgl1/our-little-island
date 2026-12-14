import { chromium } from 'playwright'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const root = mkdtempSync(join(tmpdir(), 'island-mobile-'))
const keys = [randomBytes(24).toString('hex'), randomBytes(24).toString('hex')]
let port = 0,
  proc
async function start(disk) {
  proc = spawn(process.execPath, ['server/main.ts'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      ISLAND_EPHEMERAL: '1',
      DATA_DIR: join(root, disk),
      ISLAND_KEY_A: keys[0],
      ISLAND_KEY_B: keys[1],
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const [msg] = await once(proc.stdout, 'data')
  port = Number(String(msg).match(/port: (\d+)/)[1])
}
async function stop() {
  if (proc && proc.exitCode === null) {
    proc.kill()
    await once(proc, 'exit')
  }
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  await start('initial')
  const url = 'http://127.0.0.1:' + port
  const pages = []
  const connected = new Set()
  for (const [i, key] of keys.entries()) {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 844, height: 390 },
    })
    page.on('websocket', (ws) =>
      ws.on('framereceived', (e) => {
        if (String(e.payload).startsWith('42["world"')) connected.add(i)
      }),
    )
    await page.goto(url)
    await page.fill('input[name=key]', key)
    await page.tap('form button')
    await page.waitForSelector('[data-do=create]')
    pages.push(page)
  }
  const [a, b] = pages
  await a.tap('[data-do=create]')
  await a.tap('[data-do=enter]')
  await a.waitForSelector('#room:text("1/2")')
  const code = (await a.innerText('#room')).split(' ')[1]
  await b.tap('[data-do=join]')
  await b.fill('#code', code)
  await b.tap('[data-do=enter]')
  await Promise.all(pages.map((p) => p.waitForSelector('#room:text("2/2")')))
  await a.touchscreen.tap(413, 145)
  await a.waitForSelector('h2:text("公共仓库")')
  await a.tap('[data-do="give:1"]')
  await a.waitForSelector('[data-do="take:1"]:text("取 1")')
  await a.tap('#close')
  await a.waitForFunction((code) => localStorage.getItem('save:' + code), code)
  assert.equal(connected.size, 2)
  await b.close()
  await a.goto('about:blank')
  await stop()
  await start('empty')
  await a.goto(url)
  await a.tap('[data-do=resume]')
  await a.waitForSelector('#room:text("1/2")')
  await a.tap('#bag')
  await a.waitForSelector('.cell:text("银鳍鱼"):has(b:text("0"))')
  assert.equal(await a.evaluate(() => localStorage.island), code)
  console.log(
    'Two private touch clients, both WebSockets and recovery on fresh disk passed',
  )
} finally {
  await browser.close()
  await stop()
  rmSync(root, { recursive: true, force: true })
}

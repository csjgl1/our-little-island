import { webkit, devices } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir = mkdtempSync(join(tmpdir(), 'island-webkit-'))
const proc = spawn(process.execPath, ['server/main.ts'], {
  env: { ...process.env, PORT: '0', DATA_DIR: dir },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [message] = await once(proc.stdout, 'data')
  const url = 'http://127.0.0.1:' + String(message).match(/port: (\d+)/)[1]
  assert.deepEqual(await (await fetch(url + '/health')).json(), { ok: true })
  browser = await webkit.launch()
  const pages = []
  for (let i = 0; i < 2; i++) {
    const p = await browser.newPage({
      ...devices['iPhone 13 landscape'],
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    })
    await p.goto(url)
    pages.push(p)
  }
  const [a, b] = pages
  await a.tap('[data-do=create]')
  await a.tap('[data-do=enter]')
  await a.waitForSelector('#room:text("1/2")')
  const code = (await a.innerText('#room')).split(' ')[1]
  await b.tap('[data-do=join]')
  await b.fill('#code', code)
  await b.tap('[data-do=enter]')
  await a.waitForSelector('#room:text("2/2")')
  await b.waitForSelector('#room:text("2/2")')
  await b.reload()
  await b.tap('[data-do=resume]')
  await b.waitForSelector('#room:text("2/2")')
  assert.equal(await b.evaluate(() => localStorage.island), code)
  console.log('Two WebKit sessions joined and resumed the same room')
} finally {
  await browser?.close()
  proc.kill()
  rmSync(dir, { recursive: true, force: true })
}

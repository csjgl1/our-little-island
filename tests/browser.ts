import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = mkdtempSync(join(tmpdir(), 'island-browser-'))
const proc = spawn(process.execPath, ['server/main.ts'], {
  env: { ...process.env, DATA_DIR: dir, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const [message] = await once(proc.stdout, 'data')
const url = 'http://127.0.0.1:' + String(message).match(/port: (\d+)/)![1]
const errors: string[] = []
mkdirSync('work', { recursive: true })
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  })
  try {
    const a = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const b = await browser.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    })
    for (const p of [a, b]) {
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(12000)
      await p.goto(url)
    }
    await a.locator('[data-do=create]').waitFor()
    await a.screenshot({ path: 'work/landing.png' })
    await a.click('[data-do=create]')
    await a.fill('#name', '桃桃')
    await a.click('[data-do=enter]')
    await a.waitForSelector('#room:text("1/2")')
    const code = (await a.innerText('#room')).split(' ')[1]
    await b.tap('[data-do=join]')
    await b.fill('#code', code)
    await b.fill('#name', '阿蓝')
    await b.tap('[data-do=enter]')
    await Promise.all([a, b].map((p) => p.waitForSelector('#room:text("2/2")')))
    console.log('paired via lobby', code)
    await b.tap('#social')
    await b.tap('[data-do="pose:4"]')
    await b.waitForSelector('#photo')
    await b.tap('#close')
    await b.screenshot({ path: 'work/touch.png' })
    const session = await b.context().newCDPSession(b)
    const stick = await b.locator('#joystick').boundingBox()
    const point = {
      x: stick!.x + stick!.width / 2,
      y: stick!.y + stick!.height / 2,
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point],
    })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ ...point, x: point.x + 35 }],
    })
    await b.waitForTimeout(580)
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await a.screenshot({ path: 'work/paired.png' })
    await b.touchscreen.tap(413, 105)
    await b.waitForSelector('h2:text("公共仓库")')
    await b.tap('[data-do="give:1"]')
    await a.mouse.click(627, 230)
    await a.waitForSelector('h2:text("公共仓库")')
    await a.waitForSelector('[data-do="take:1"]:text("取 1")')
    await a.click('[data-do="take:1"]')
    await b.waitForSelector('[data-do="take:1"]:text("取 0")')
    await a.click('#close')
    await b.tap('#close')
    console.log('touch and mouse shared inventory synchronized')
    await b.context().setOffline(true)
    await a.waitForSelector('#room:text("1/2")', { timeout: 52000 })
    await a.mouse.click(440, 172)
    await a.waitForSelector('h2:text("海边小屋")')
    await a.click('[data-do="pick:2"]')
    await a.click('[data-do="cell:1"]')
    await a.waitForSelector('#info:text("62")')
    await b.context().setOffline(false)
    await b.waitForSelector('#room:text("2/2")', { timeout: 25000 })
    await b.waitForSelector('#info:text("62")')
    await b.tap('#bag')
    await b.waitForSelector('.cell:text("银鳍鱼"):has(b:text("0"))')
    await b.tap('#close')
    await a.click('#close')
    await b.screenshot({ path: 'work/rejoin.png' })
    await b.touchscreen.tap(555, 119)
    await b.waitForSelector('h2:text("海风餐厅")')
    await b.tap('[data-do=start]')
    await b.waitForSelector('#needle')
    await b.screenshot({ path: 'work/cooking.png' })
    await b.tap('#close')
    await b.reload()
    await b.tap('[data-do=resume]')
    await b.waitForSelector('#room:text("2/2")')
    assert.equal(await b.evaluate(() => localStorage.getItem('island')), code)
    assert.deepEqual(errors, [])
    console.log(
      'solo play, auto reconnect, cooking UI, reload and saved identity passed',
    )
  } finally {
    await browser.close()
  }
} finally {
  proc.kill()
  await once(proc, 'exit')
  rmSync(dir, { recursive: true, force: true })
}

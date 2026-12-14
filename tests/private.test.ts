import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { io, type Socket } from 'socket.io-client'
import { snapshots } from '../server/backups.ts'

test(
  'authenticated private server binds each login to one seat, protects sockets and exports a restorable save',
  { timeout: 30000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'island-guarded-'))
    const a = randomBytes(20).toString('hex'),
      b = randomBytes(20).toString('hex')
    const proc = spawn(process.execPath, ['server/main.ts'], {
      env: {
        ...process.env,
        PORT: '0',
        NODE_ENV: 'production',
        DATA_DIR: dir,
        ISLAND_KEY_A: a,
        ISLAND_KEY_B: b,
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const sockets: Socket[] = []
    t.after(async () => {
      sockets.forEach((s) => s.close())
      if (proc.exitCode === null) {
        proc.kill()
        await once(proc, 'exit')
      }
      rmSync(dir, { recursive: true, force: true })
    })
    const [line] = await once(proc.stdout, 'data')
    const url = 'http://127.0.0.1:' + String(line).match(/port: (\d+)/)![1]
    async function login(key: string) {
      const res = await fetch(url + '/unlock', {
        method: 'POST',
        body: new URLSearchParams({ key }),
        redirect: 'manual',
      })
      assert.equal(res.status, 303)
      const cookie = res.headers.get('set-cookie')!
      for (const attr of ['Secure', 'HttpOnly', 'SameSite=Lax'])
        assert.ok(cookie.includes(attr))
      return cookie.split(';')[0]
    }
    const connect = (cookie: string) => {
      const s = io(url, {
        extraHeaders: { Cookie: cookie },
        forceNew: true,
        reconnection: false,
        transports: ['websocket'],
      })
      sockets.push(s)
      return s
    }
    type Join = { token: string; code: string; i: number }
    function enter(s: Socket, code = '', token = '') {
      return new Promise<Join>((resolve, reject) => {
        s.once('joined', resolve)
        s.once('rejected', (v) => reject(Error(v)))
        s.emit('enter', { create: !code, code, token, name: '岛民' })
      })
    }
    assert.equal((await fetch(url + '/health')).status, 200)
    assert.equal((await fetch(url + '/backup')).status, 401)
    assert.equal((await fetch(url + '/session')).status, 401)
    assert.equal(
      (
        await fetch(url + '/unlock', {
          method: 'POST',
          body: new URLSearchParams({ key: 'bad' }),
        })
      ).status,
      401,
    )
    await new Promise<void>((resolve, reject) => {
      const s = connect('')
      s.once('connect_error', () => resolve())
      s.once('connect', () => reject(Error('unauthenticated socket')))
    })
    const ca = await login(a),
      cb = await login(b)
    assert.equal(
      (await fetch(url + '/session', { headers: { cookie: ca + 'x' } })).status,
      401,
    )
    const host = await enter(connect(ca))
    assert.equal(host.i, 0)
    await assert.rejects(
      enter(connect(cb), host.code, host.token),
      /自己的个人口令/,
    )
    const guest = await enter(connect(cb), host.code)
    assert.equal(guest.i, 1)
    assert.equal((await enter(connect(ca), host.code)).i, 0)
    await assert.rejects(enter(connect(cb)), /已有小岛/)
    const out = await fetch(url + '/backup', { headers: { cookie: ca } })
    assert.equal(out.status, 200)
    const file = join(dir, 'restore.sqlite')
    writeFileSync(file, new Uint8Array(await out.arrayBuffer()))
    const db = new DatabaseSync(file, { readOnly: true })
    assert.equal(
      db.prepare('PRAGMA integrity_check').get()?.integrity_check,
      'ok',
    )
    const row = db
      .prepare('SELECT data FROM islands WHERE code=?')
      .get(host.code)
    const saved = JSON.parse(String(row?.data))
    assert.deepEqual(saved.owners, [0, 1])
    assert.equal(saved.s.people.length, 2)
    assert.equal(saved.s.coins, 80)
    assert.ok(!String(row?.data).includes(guest.token))
    db.close()
  },
)

test('first scheduled snapshot preserves existing data', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'island-backup-'))
  const db = new DatabaseSync(join(dir, 'test.sqlite'))
  try {
    db.exec(
      "CREATE TABLE islands(code TEXT);INSERT INTO islands VALUES('ABC123')",
    )
    const copies = snapshots(db, dir)
    const file = await copies.now()
    await copies.stop()
    const restored = new DatabaseSync(file, { readOnly: true })
    assert.equal(
      restored.prepare('SELECT code FROM islands').get()?.code,
      'ABC123',
    )
    restored.close()
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('ephemeral storage restores only authentic matching snapshots into empty databases', async () => {
  const { seal, recoverEmpty } = await import('../server/recovery.ts')
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE islands (code TEXT PRIMARY KEY,data TEXT)')
  const data = JSON.stringify({ s: { code: 'ABC123', coins: 58 } })
  const copy = seal(data)
  assert.equal(recoverEmpty(db, 'ABC123', 'x' + copy), false)
  assert.equal(recoverEmpty(db, 'DEF234', copy), false)
  assert.equal(recoverEmpty(db, 'ABC123', copy), true)
  assert.equal(recoverEmpty(db, 'ABC123', copy), false)
  assert.equal(db.prepare('SELECT data FROM islands').get()?.data, data)
  db.close()
})

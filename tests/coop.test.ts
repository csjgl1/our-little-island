import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { io, type Socket } from 'socket.io-client'
import { spot, dist, meter, type Island, walkable } from '../shared/world.ts'

test(
  'Two live Socket.IO clients share one authoritative saved island',
  { timeout: 65000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'island-test-'))
    const start = async () => {
      const proc = spawn(process.execPath, ['server/main.ts'], {
        env: { ...process.env, DATA_DIR: dir, PORT: '0' },
        stdio: ['ignore', 'pipe', 'inherit'],
      })
      const [message] = await once(proc.stdout, 'data')
      return {
        proc,
        url: 'http://127.0.0.1:' + String(message).match(/port: (\d+)/)![1],
      }
    }
    let server = await start()
    const clients: Socket[] = []
    function receivedFrom(socket: Socket, event: string) {
      return new Promise<any[]>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('missing ' + event + ' from ' + server.url)),
          4000,
        )
        socket.once(event, (...args) => {
          clearTimeout(timeout)
          resolve(args)
        })
      })
    }
    t.after(async () => {
      clients.forEach((c) => c.close())
      if (server.proc.exitCode === null) {
        server.proc.kill()
        await once(server.proc, 'exit')
      }
      rmSync(dir, { recursive: true, force: true })
    })
    const connect = () => {
      const socket = io(server.url, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
      })
      clients.push(socket)
      let state: Island,
        online: boolean[] = []
      socket.on('world', (s, o) => {
        state = s
        online = o
      })
      async function until(ok: (s: Island) => boolean, label = 'condition') {
        const deadline = Date.now() + 7500
        while (!state || !ok(state)) {
          if (Date.now() > deadline)
            throw new Error('timeout: ' + label + ' ' + JSON.stringify(state))
          await new Promise((resolve) => setTimeout(resolve, 15))
        }
      }
      return {
        socket,
        until,
        get s() {
          return state
        },
        get online() {
          return online
        },
        async enter(code = '', token = '') {
          const received = receivedFrom(socket, 'joined')
          socket.emit('enter', {
            name: code ? '搭档' : '岛主',
            code,
            token,
            create: !code,
          })
          const [a] = await received
          await until(() => true)
          return a
        },
        async go(id: string, index: number) {
          const p = spot(id)!
          socket.emit('go', p.x, p.y, id)
          await until((s) => dist(s.people[index], p) < 4.1, id)
        },
        async act(kind: string, n?: number, m?: number, id?: string) {
          const result = receivedFrom(socket, 'notice')
          socket.emit('act', { kind, n, m, id })
          return (await result)[0] as string
        },
      }
    }
    let a = connect(),
      b = connect()
    const host = await a.enter(),
      guest = await b.enter(host.code)
    await a.until((s) => s.people.length === 2)
    assert.deepEqual(a.online, [true, true])
    assert.notEqual(host.token, guest.token)
    assert.equal(JSON.stringify(b.s).includes(host.token), false)
    const third = connect(),
      rejected = receivedFrom(third.socket, 'rejected')
    third.socket.emit('enter', { name: '第三人', code: host.code })
    assert.match((await rejected)[0], /两位/)
    third.socket.close()
    t.diagnostic('joined both seats; third refused')
    assert.match(await a.act('use', 0, 0, 'plot0'), /靠近/)
    await Promise.all([a.go('plot0', 0), b.go('plot0', 1)])
    await b.until((s) => dist(s.people[0], spot('plot0')!) < 4.1)
    await Promise.all([
      a.act('use', 0, 0, 'plot0'),
      b.act('use', 0, 0, 'plot0'),
    ])
    await a.until((s) => s.beds[0] === -1)
    assert.ok(
      [6, 10].includes(a.s.people.reduce((v, p) => v + p.bag.tomato, 0)),
    )
    await b.act('use', 0, 0, 'plot0')
    await a.until((s) => s.beds[0] > s.time)
    await Promise.all([a.go('store', 0), b.go('store', 1)])
    await a.act('take', 0)
    const race = await Promise.all([a.act('take', 0), b.act('take', 0)])
    assert.equal(race.filter((r) => r.includes('取出')).length, 1)
    await b.until((s) => s.store.tomato === 0)
    await a.act('give', 0)
    await b.until((s) => s.store.tomato === 1)
    await b.act('take', 0)
    t.diagnostic('movement, range checks, farm and last-item race passed')
    await Promise.all([a.go('kitchen', 0), b.go('kitchen', 1)])
    await a.act('start')
    await b.act('start')
    for (let j = 0; j < 3; j++) {
      await a.until((s) => {
        const c = s.people[0].cook!
        return (
          s.time - c.last > 440 &&
          Math.abs(meter(s.time - c.start) - 0.5) < 0.13
        )
      }, 'cook')
      await Promise.all([a.act('hit'), b.act('hit')])
    }
    await b.until((s) => s.coins === 106)
    await a.until((s) => s.served === 1)
    assert.equal(a.s.coins, b.s.coins)
    assert.equal(b.s.served, 1)
    t.diagnostic('contested three-step order paid once')
    a.socket.emit('move', 0, -1)
    await new Promise((r) => setTimeout(r, 470))
    assert.ok(
      a.s.people[0].y >= 114 && walkable(a.s.people[0].x, a.s.people[0].y),
    )
    b.socket.close()
    await a.until(() => !a.online[1])
    await a.go('tree2', 0)
    await a.act('use', 0, 0, 'tree2')
    await a.go('home', 0)
    await a.act('buy', 1, 4)
    assert.equal(a.s.coins, 88)
    b = connect()
    assert.equal((await b.enter(host.code, guest.token)).i, 1)
    assert.equal(b.s.coins, 88)
    assert.equal(b.s.decor[1], 4)
    assert.deepEqual(b.s.people[1].bag, a.s.people[1].bag)
    t.diagnostic('disconnect, solo construction and identity rejoin passed')
    await b.go('fish', 1)
    await b.act('use', 0, 0, 'fish')
    await b.until((s) => s.people[1].bite > 0 && s.people[1].bite <= s.time)
    assert.match(await b.act('use', 0, 0, 'fish'), /\+1/)
    const before = b.s
    server.proc.kill('SIGKILL')
    await once(server.proc, 'exit')
    server = await start()
    a = connect()
    b = connect()
    assert.equal((await b.enter(host.code, guest.token)).i, 1)
    assert.equal((await a.enter(host.code, host.token)).i, 0)
    for (const after of [a.s, b.s]) {
      assert.deepEqual(
        after.people.map((p) => p.bag),
        before.people.map((p) => p.bag),
      )
      assert.deepEqual(after.beds, before.beds)
      assert.deepEqual(after.store, before.store)
      assert.equal(after.coins, before.coins)
      assert.deepEqual(after.decor, before.decor)
      assert.equal(after.served, 1)
    }
    t.diagnostic('fishing and SQLite recovery after process kill passed')
  },
)

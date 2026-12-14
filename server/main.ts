import { restore, mechanisms, ground } from './tide.ts'
import { nearSite, visible, bells } from '../shared/tide.ts'
import { createServer } from 'node:http'
import { randomBytes, randomInt, createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import express from 'express'
import { protect, seat, guarded } from './access.ts'
import { snapshots } from './backups.ts'
import { Server, type Socket } from 'socket.io'
import { newIsland, player, action, tick } from './game.ts'
import {
  type Point,
  type Island,
  dist,
  route,
  spot,
  reachable,
} from '../shared/world.ts'
import { seal, recoverEmpty } from './recovery.ts'
const portable = guarded && process.env.ISLAND_EPHEMERAL === '1'
const app = express()
const http = createServer(app)
const io = new Server(http, {
  maxHttpBufferSize: portable ? 16384 : 4096,
  serveClient: false,
  pingInterval: 12000,
  pingTimeout: 12000,
  allowRequest: (req, done) => {
    const origin = req.headers.origin
    const sameSite =
      req.headers['sec-fetch-site'] !== 'cross-site' &&
      (!origin ||
        !guarded ||
        req.headers['sec-fetch-site'] === 'same-origin' ||
        origin === 'https://' + req.headers.host ||
        origin === 'http://' + req.headers.host)
    done(null, sameSite && (!guarded || seat(req) >= 0))
  },
})
process.umask(0o077)
const dir = process.env.DATA_DIR || 'data'
mkdirSync(dir, { recursive: true })
const db = new DatabaseSync(dir + '/island.sqlite')
db.exec(
  'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS islands (code TEXT PRIMARY KEY, data TEXT NOT NULL)',
)
const backups = snapshots(db, dir)
app.get('/health', (_req, res) => {
  try {
    db.prepare('SELECT code FROM islands LIMIT 1').get()
    if (!backups.healthy()) throw Error()
    res.json({ ok: true })
  } catch {
    res.status(503).json({ ok: false })
  }
})
protect(app)
app.get('/session', (_req, res) => res.sendStatus(204))
app.use(express.static('dist'))
if (guarded) {
  let lastExport = -Infinity
  app.get('/backup', async (req, res) => {
    if (req.headers['sec-fetch-site'] === 'cross-site') {
      res.sendStatus(403)
      return
    }
    if (Date.now() - lastExport < 30000) {
      res.status(429).send('请等 30 秒后再下载')
      return
    }
    lastExport = Date.now()
    for (const r of rooms.values()) save(r)
    const file = await backups.now()
    res.download(
      file,
      'island-' + new Date().toISOString().slice(0, 10) + '.sqlite',
    )
  })
}
const read = db.prepare('SELECT data FROM islands WHERE code=?')
const write = db.prepare('INSERT OR REPLACE INTO islands VALUES (?,?)')
type Control = {
  socket: Socket
  dx: number
  dy: number
  path: Point[]
  target: string
  expiry: number
}
type Room = {
  s: Island
  keys: string[]
  owners?: number[]
  controls: (Control | null)[]
}
const rooms = new Map<string, Room>()
function save({ s, keys, owners }: Room) {
  const data = JSON.stringify({ s, keys, owners })
  write.run(s.code, data)
  if (portable) io.to(s.code).emit('recovery', s.code, seal(data))
}
function sync(r: Room) {
  const world = { ...r.s, tide: { ...r.s.tide, score: [] } }
  r.controls.forEach((control, i) =>
    control?.socket.emit(
      'world',
      world,
      r.controls.map(Boolean),
      nearSite(r.s.people[i], 'reader')
        ? r.s.tide.score.map((n) => bells[n]).join(' · ')
        : '',
    ),
  )
}
function createCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  do {
    code = Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join('')
  } while (read.get(code) || rooms.has(code))
  return code
}
const hash = (t: string) => createHash('sha256').update(t).digest('hex')
io.on('connection', (socket) => {
  const owner = seat(socket.request)
  if (guarded && owner < 0) {
    socket.disconnect(true)
    return
  }
  let r: Room | undefined,
    i = -1,
    c: Control
  let budget = 60,
    last = Date.now()
  function allow(cost = 1) {
    const now = Date.now()
    budget = Math.min(60, budget + (now - last) * 0.03)
    last = now
    if (budget < cost) return false
    budget -= cost
    return true
  }
  const notice = (msg: string) => socket.emit('notice', msg)
  socket.on('enter', (a) => {
    if (
      r ||
      !allow(8) ||
      !a ||
      typeof a.name !== 'string' ||
      typeof a.code !== 'string'
    )
      return
    if (
      guarded &&
      a.create === true &&
      db.prepare('SELECT 1 FROM islands LIMIT 1').get()
    ) {
      socket.emit('rejected', '已有小岛，请选择继续回岛或输入房间码')
      return
    }
    const code = a.create === true ? createCode() : a.code.toUpperCase()
    const fail = (msg: string) => socket.emit('rejected', msg)
    if (!/^[A-Z2-9]{6}$/.test(code)) return fail('请输入 6 位房间码')
    let room = rooms.get(code)
    if (!room) {
      if (portable && !a.create && recoverEmpty(db, code, a.copy))
        notice('已从这台设备的备份恢复')
      const row = read.get(code) as { data: string } | undefined
      if (!row && a.create !== true) return fail('没找到这座岛，请核对房间码')
      room = {
        ...(row ? JSON.parse(row.data) : { s: newIsland(code), keys: [] }),
        controls: [null, null],
      } as Room
      restore(room.s)
    }
    let token = typeof a.token === 'string' ? a.token : ''
    i = room.keys.indexOf(hash(token))
    // Private deployments bind a seat on first successful entry. Old saves still require their original token.
    if (guarded) {
      room.owners ??= room.keys.map(() => -1)
      const bound = room.owners.indexOf(owner)
      if (bound >= 0) {
        if (i !== bound) {
          token = randomBytes(18).toString('hex')
          room.keys[bound] = hash(token)
        }
        i = bound
      } else if (i >= 0 && room.owners[i] !== -1)
        return fail('请使用自己的个人口令和密钥')
    }
    if (i < 0) {
      if (token) return fail('个人密钥不匹配，请核对房间码和密钥')
      if (room.keys.length >= 2)
        return fail('小岛已有两位主人，请用原来的浏览器或个人回岛密钥')
      token = randomBytes(18).toString('hex')
      i = room.keys.push(hash(token)) - 1
      room.s.people.push(
        player(a.name.trim().slice(0, 8) || ['小桃', '小海'][i], i),
      )
    }
    if (guarded) room.owners![i] = owner
    r = room
    rooms.set(code, r)
    const old = r.controls[i]
    c = { socket, dx: 0, dy: 0, path: [], target: '', expiry: 0 }
    r.controls[i] = c
    if (old) {
      old.socket.emit('rejected', '已在另一个窗口回岛')
      old.socket.disconnect(true)
    }
    socket.join(code)
    save(r)
    socket.emit('joined', { code, token, i, guarded })
    sync(r)
  })
  socket.on('move', (x, y) => {
    if (!r || !allow() || !Number.isFinite(x) || !Number.isFinite(y)) return
    const len = Math.max(1, Math.hypot(x, y))
    c.dx = x / len
    c.dy = y / len
    c.expiry = r.s.time + 400
    c.path = []
    c.target = ''
  })
  socket.on('go', (x, y, id) => {
    if (!r || !allow(5) || !Number.isFinite(x) || !Number.isFinite(y)) return
    const p = r.s.people[i]
    const end = p.zone
      ? visible(r.s, p.zone).find((v) => v.id === id)
      : spot(id)
    if (id && !end) return
    c.dx = c.dy = 0
    c.target = end?.id || ''
    c.path = route(p, end || { x, y }, ground(r.s, p))
  })
  socket.on('act', (a) => {
    if (!r || !allow(3) || !a || typeof a.kind !== 'string') return
    const zone = r.s.people[i].zone,
      before = r.s.tide.done.length,
      handoff = r.s.tide.passed
    const msg = action(r.s, i, r.controls.map(Boolean), a)
    if (zone !== r.s.people[i].zone) {
      c.dx = c.dy = 0
      c.target = ''
      c.path = []
    }
    save(r)
    sync(r)
    if (
      zone === 3 &&
      a.kind === 'use' &&
      typeof a.id === 'string' &&
      /^note[0-2]$/.test(a.id) &&
      nearSite(r.s.people[i], a.id)
    )
      io.to(r.s.code).emit('bell', Number(a.id.slice(-1)))
    if (
      (zone > 0 && before !== r.s.tide.done.length) ||
      (!handoff && r.s.tide.passed)
    )
      io.to(r.s.code).emit('notice', msg)
    else notice(msg)
  })
  socket.on('disconnect', () => {
    if (!r || r.controls[i] !== c) return
    r.controls[i] = null
    mechanisms(r.s, r.controls.map(Boolean), 0)
    save(r)
    sync(r)
    if (!r.controls.some(Boolean)) rooms.delete(r.s.code)
  })
})
let previous = performance.now(),
  frame = 0
setInterval(() => {
  const now = performance.now(),
    dt = Math.min(100, now - previous)
  previous = now
  frame++
  for (const r of rooms.values()) {
    const s = r.s
    tick(s, dt)
    r.controls.forEach((c, i) => {
      if (!c) return
      const p = s.people[i],
        walkable = ground(s, p)
      if (c.expiry < s.time) c.dx = c.dy = 0
      let steps = dt * (p.pose === '夹到啦' ? 0.115 : 0.074)
      while (steps > 0) {
        const aim = c.path[0],
          d = aim ? dist(p, aim) : Infinity
        if (d < 0.01) {
          c.path.shift()
          continue
        }
        const dx = aim ? (aim.x - p.x) / d : c.dx,
          dy = aim ? (aim.y - p.y) / d : c.dy
        if (!dx && !dy) break
        const len = Math.min(steps, d, 1.5)
        steps -= len
        const x = aim && d <= len ? aim.x : p.x + dx * len,
          y = aim && d <= len ? aim.y : p.y + dy * len
        if (walkable(x, y)) {
          p.x = x
          p.y = y
        } else if (aim) {
          c.path = []
          c.target = ''
          break
        } else if (walkable(x, p.y)) p.x = x
        else if (walkable(p.x, y)) p.y = y
        p.face = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : dy < 0 ? 2 : 0
        if (d <= len) c.path.shift()
      }
      if (c.target && !c.path.length) {
        if (reachable(p, c.target) || nearSite(p, c.target))
          c.socket.emit('arrived', c.target)
        c.target = ''
      }
      if (!reachable(p, 'fish')) p.bite = 0
    })
    if (mechanisms(s, r.controls.map(Boolean), dt)) {
      io.to(s.code).emit('notice', '双印共鸣 · 两侧石门打开，星砂 +2')
      save(r)
    }
    if (frame % 2 === 0) sync(r)
    if (frame % 80 === 0) save(r)
  }
}, 25)
for (const sig of ['SIGTERM', 'SIGINT'])
  process.once(sig, async () => {
    await backups.stop()
    for (const r of rooms.values()) save(r)
    db.close()
    process.exit()
  })
http.listen(
  Number(process.env.PORT || 3000),
  guarded ? '0.0.0.0' : '127.0.0.1',
  () => console.log('Island ready', http.address()),
)

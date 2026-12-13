import { createServer } from 'node:http'
import { randomBytes, randomInt, createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import express from 'express'
import { Server, type Socket } from 'socket.io'
import { newIsland, player, action, tick } from './game.ts'
import {
  type Point,
  type Island,
  dist,
  route,
  walkable,
  spot,
  reachable,
} from '../shared/world.ts'
const app = express()
app.use(express.static('dist'))
app.get('/health', (_req, res) => res.json({ ok: true }))
const http = createServer(app)
const io = new Server(http, { maxHttpBufferSize: 4096, serveClient: false })
const dir = process.env.DATA_DIR || 'data'
mkdirSync(dir, { recursive: true })
const db = new DatabaseSync(dir + '/island.sqlite')
db.exec(
  'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS islands (code TEXT PRIMARY KEY, data TEXT NOT NULL)',
)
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
type Room = { s: Island; keys: string[]; controls: (Control | null)[] }
const rooms = new Map<string, Room>()
function save({ s, keys }: Room) {
  write.run(s.code, JSON.stringify({ s, keys }))
}
function sync(r: Room) {
  io.to(r.s.code).emit('world', r.s, r.controls.map(Boolean))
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
    const code = a.create === true ? createCode() : a.code.toUpperCase()
    const fail = (msg: string) => socket.emit('rejected', msg)
    if (!/^[A-Z2-9]{6}$/.test(code)) return fail('请输入 6 位房间码')
    let room = rooms.get(code)
    if (!room) {
      const row = read.get(code) as { data: string } | undefined
      if (!row && a.create !== true) return fail('没找到这座岛，请核对房间码')
      room = {
        ...(row ? JSON.parse(row.data) : { s: newIsland(code), keys: [] }),
        controls: [null, null],
      } as Room
    }
    let token = typeof a.token === 'string' ? a.token : ''
    i = room.keys.indexOf(hash(token))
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
    socket.emit('joined', { code, token, i })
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
    const end = spot(id)
    c.dx = c.dy = 0
    c.target = end?.id || ''
    c.path = route(r.s.people[i], end || { x, y })
  })
  socket.on('act', (a) => {
    if (!r || !allow(3) || !a || typeof a.kind !== 'string') return
    const msg = action(r.s, i, r.controls.map(Boolean), a)
    save(r)
    sync(r)
    notice(msg)
  })
  socket.on('disconnect', () => {
    if (!r || r.controls[i] !== c) return
    r.controls[i] = null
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
      const p = s.people[i]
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
        if (reachable(p, c.target)) c.socket.emit('arrived', c.target)
        c.target = ''
      }
      if (!reachable(p, 'fish')) p.bite = 0
    })
    if (frame % 2 === 0) sync(r)
    if (frame % 80 === 0) save(r)
  }
}, 25)
for (const sig of ['SIGTERM', 'SIGINT'])
  process.on(sig, () => {
    for (const r of rooms.values()) save(r)
    db.close()
    process.exit()
  })
http.listen(Number(process.env.PORT || 3000), '0.0.0.0', () =>
  console.log('Island ready', http.address()),
)

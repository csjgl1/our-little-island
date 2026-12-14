import {
  type Island,
  type Player,
  type Point,
  plots,
  spots,
  clock,
} from '../shared/world'
import { visible, nearSite, gate, type Site } from '../shared/tide'
import forest from './images/forest.webp'
import cover from './images/cover.webp'
import harbor from './images/harbor.webp'
import caves from './images/caves.webp'
import treasure from './images/treasure.webp'

function load(src: string) {
  const pic = new Image()
  pic.src = src
  return pic
}
const title = load(cover),
  grove = load(forest),
  isle = load(harbor),
  rooms = load(caves),
  icons = load(treasure)
let c: CanvasRenderingContext2D
let aspect = 1
const tau = Math.PI * 2
type Color = string | CanvasGradient
function ellipse(
  x: number,
  y: number,
  w: number,
  h: number,
  color: Color,
  line = '',
  size = 0.65,
) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fillStyle = color
  c.fill()
  if (line) {
    c.strokeStyle = line
    c.lineWidth = size
    c.stroke()
  }
}
function path(data: string, color: Color, line = '', width = 0.7) {
  const shape = new Path2D(data)
  c.fillStyle = color
  c.fill(shape)
  if (line) {
    c.strokeStyle = line
    c.lineWidth = width
    c.stroke(shape)
  }
}
function gradient(y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a))
  return g
}
function light(x: number, y: number, w: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, w)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  ellipse(x, y, w, w, g)
}
function star(x: number, y: number, r: number, col = '#fffbce') {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  path(
    'M0 -1 Q.09 -.08 .72 0 Q.09 .08 0 1 Q-.09 .08 -.72 0 Q-.09 -.08 0 -1',
    col,
  )
  c.restore()
}
function tag(x: number, y: number, label: string, ink = '#ffefba', size = 7.2) {
  c.save()
  c.translate(x, y)
  c.scale(aspect, 1)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = 'bold ' + size + 'px "PingFang SC",sans-serif'
  const w = c.measureText(label).width + 11,
    h = size + 5
  c.fillStyle = '#102332dc'
  c.beginPath()
  if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, h / 2)
  else c.rect(-w / 2, -h / 2, w, h)
  c.fill()
  c.strokeStyle = '#ffe5999e'
  c.lineWidth = 0.45
  c.stroke()
  c.fillStyle = ink
  c.fillText(label, 0, 0.3)
  c.restore()
}
function sprite(n: number, x: number, y: number, w: number, h = w) {
  if (!icons.naturalWidth) return
  const step = icons.naturalWidth / 4
  c.drawImage(
    icons,
    step * (n % 4) + 1,
    step * Math.floor(n / 4) + 1,
    step - 2,
    step - 2,
    x - (w * aspect) / 2,
    y - h,
    w * aspect,
    h,
  )
}
export function itemIcon(n: number) {
  const piece = document.createElement('canvas')
  piece.width = piece.height = 96
  if (!icons.naturalWidth) return ''
  const ctx = piece.getContext('2d')!
  const step = icons.naturalWidth / 4
  ctx.drawImage(
    icons,
    step * (n % 4) + 1,
    step * Math.floor(n / 4) + 1,
    step - 2,
    step - 2,
    0,
    0,
    96,
    96,
  )
  return piece.toDataURL()
}
export function panIngredients(ctx: CanvasRenderingContext2D, flip: number) {
  const prev = c,
    k = aspect
  c = ctx
  aspect = 1
  sprite(9, -7, 3 - flip * 11, 15)
  sprite(8, 5, 3 - flip * 11, 17)
  c = prev
  aspect = k
}
function player(p: Player, t: number, moving: boolean) {
  const ink = '#462937',
    skin = ['#ffe2bd', '#efb17f', '#ae6f54'][p.skin]
  const hair = ['#903f2a', '#394066', '#7c4e31', '#835176'][p.hair]
  const suit = [
    '#e54740',
    '#168bb1',
    '#399975',
    '#9570c8',
    '#e69723',
    '#e16494',
  ][p.dress]
  const step = moving || p.pose === '跳舞' ? Math.sin(t / 68) : 0
  const happy = ['击掌', '欢呼', '拥抱', '合影', '夹到啦'].includes(p.pose)
  const bounce = happy ? Math.abs(Math.sin(t / 145)) * 5 : Math.abs(step) * 2
  c.save()
  c.translate(0, -bounce)
  c.rotate(step * 0.075)
  for (const d of [-1, 1]) {
    ellipse(d * 3.5 + step * 1.6, -2 - d * step * 1.6, 2.9, 2.3, '#884730', ink)
    ellipse(d * 3.5 + step * 1.6, -3 - d * step * 1.6, 2.2, 0.6, '#e7a459')
  }
  path(
    'M-6 -14 Q-8 -11 -8 -5 Q0 -1 8 -5 Q9 -10 5 -14 Z',
    gradient(-13, 11, suit, suit, ink),
    ink,
  )
  path('M-7 -6 Q0 -3 7 -6', 'transparent', '#ffc35a', 1)
  ellipse(0, -9, 1, 1, '#ffcf61')
  for (const d of [-1, 1]) {
    const y = happy ? -17 : -9 + step * d * 2
    ellipse(8 * d, (y - 11) / 2, 2.8, 3.4, suit, ink)
    ellipse(9 * d, y, 2.15, 2.4, skin, ink)
  }
  c.translate(0, Math.sin(t / 370) * 0.45)
  if (p.hair === 0 || p.hair === 3)
    for (const d of [-1, 1]) {
      ellipse(10 * d, -16, 4.6, p.hair === 0 ? 6 : 8, hair, ink)
      ellipse(11 * d, -18, 3.6, 1.3, '#ffb441', ink)
    }
  ellipse(0, -14, 8.5, 2.6, '#ffe392', ink)
  ellipse(0, -23, 12.8, 11.7, gradient(-34, 21, hair, ink), ink, 1)
  if (p.face !== 2 || !moving) {
    c.save()
    c.translate(moving ? p.face * 1.8 : 0, 0)
    ellipse(0, -20, 10.9, 8.4, gradient(-28, 15, '#bd6950', skin, skin), ink)
    for (const d of [-1, 1]) {
      ellipse(d * 7, -17, 2, 1, '#ed7973aa')
      if (happy || t % 3640 < 95)
        path(
          'M' + (d * 4 - 1.5) + ' -19 q1.5 -2.8 3 0',
          'transparent',
          ink,
          1.1,
        )
      else {
        ellipse(d * 4.4, -19.6, 1.65, 2.45, '#2e2133')
        ellipse(d * 4.4 - 0.45, -20.6, 0.6, 0.78, '#fff')
        ellipse(d * 4.4 + 0.3, -18.5, 0.65, 0.38, '#cd8767')
      }
    }
    if (happy) ellipse(0, -16.8, 1.45, 1.2, '#bd4a46', ink, 0.45)
    else path('M-1 -16.8 Q0 -15.6 1 -16.8', 'transparent', ink, 0.65)
    if (p.pose === '焦了') ellipse(6, -16, 4, 2, '#1e1936aa')
    c.restore()
    path(
      'M-12 -23 Q-10 -32 1 -32 Q13 -31 12 -19 Q7 -21 5 -26 Q6 -24 6 -22 Q1 -23 0 -26 Q-1 -23 -6 -22 L-4 -25 Q-9 -23 -10 -18 Z',
      gradient(-31, 10, hair, hair, ink),
      ink,
    )
  }
  // Stitched travel cap, ribbon and enamel star pin.
  path(
    'M-13 -26 Q-14 -36 -3 -38 Q8 -41 13 -30 L14 -26 Q0 -30 -13 -26Z',
    gradient(-39, 13, '#ffedac', suit, suit, ink),
    ink,
    1,
  )
  path(
    'M-14 -27 Q-3 -31 13 -27 Q17 -24 12 -24 Q2 -27 -13 -24 Q-17 -24 -14 -27Z',
    suit,
    ink,
  )
  path('M-12 -27 Q0 -30 12 -27', 'transparent', '#ffdd88', 0.7)
  path('M-8 -31 Q-7 -36 -2 -36', 'transparent', '#fff6db99', 1)
  ellipse(9, -29, 3, 3, '#f4a63d', ink)
  star(9, -29, 3.2)
  c.restore()
}
function portal(a: Site, t: number, locked: boolean) {
  const { x, y, id } = a
  const down = ['back2', 'back3', 'back4', 'out', 'return'].includes(id)
  const color = locked ? '#beccdc' : down ? '#ffce78' : '#82ffec'
  light(x, y - 5, 24, color + '88')
  c.save()
  c.translate(x, y - 4 + Math.sin(t / 400) * 1.4)
  const ang = id === 'east' ? 1 : id === 'west' ? -1 : down ? 2 : 0
  c.rotate((ang * Math.PI) / 2)
  path('M0 -10 L8 1 L0 -2 L-8 1 Z', color, '#25354e', 1)
  path('M0 1 L5 4 L0 10 L-5 4Z', '#fff8c4', '#674c3f')
  c.restore()
  tag(x, y - 25, (locked ? '未开 · ' : '') + a.label, color, 8.1)
}
function station(a: Site, s: Island, t: number) {
  const { x, y, id } = a,
    d = s.tide
  const bob = Math.sin(t / 350 + x) * 1.8
  if (id === 'glint') {
    light(x, y - 3, 16, '#b5feffca')
    star(x, y - 4, 6 + bob)
    return
  }
  if (['sun', 'luna', 'pass', 'receive'].includes(id)) {
    const hot = ['sun', 'pass'].includes(id)
    const lit =
      s.people.some((p) => nearSite(p, id)) ||
      (a.zone === 1 && d.done.includes('q5'))
    const col = hot ? '#ffcc52' : '#8dfaff'
    light(x, y - 6, lit ? 38 : 25, col + '88')
    c.save()
    c.translate(x, y)
    c.scale(aspect, 0.68)
    ellipse(0, 2, 22, 22, '#172743', '#122237')
    ellipse(0, 0, 22, 22, lit ? col : '#233749', col, 1.3)
    ellipse(0, 0, 18, 18, '#1b3248', col, 0.55)
    for (let j = 0; j < 12; j++) {
      c.rotate(tau / 12)
      star(0, -15, 1.75, col)
    }
    if (id === 'luna') path('M3 -10 A10 10 0 1 0 10 3 A9 9 0 0 1 3 -10', col)
    else if (id === 'sun') {
      ellipse(0, 0, 7, 7, col)
      for (let j = 0; j < 8; j++) {
        c.rotate(tau / 8)
        star(0, -10, 2.4, col)
      }
    } else path('M-7 -10 L7 0 L-7 10 L-3 0Z', col)
    if (a.zone === 1 && d.hold > 0) {
      c.beginPath()
      c.arc(0, 0, 24, -tau / 4, -tau / 4 + tau * Math.min(1, d.hold / 1500))
      c.strokeStyle = '#fff'
      c.lineWidth = 2
      c.stroke()
    }
    c.restore()
    tag(x, y + 24, a.label, col)
    return
  }
  const codes: Record<string, number> = {
    cache: d.found ? 14 : 4,
    heartwood: d.claimed ? 14 : 4,
    reader: 7,
    spark: 12,
    morel: 9,
    dew: 9,
    gold: 8,
    shrimp: 8,
    pack: 11,
    moth: 10,
    bud: 13,
    note0: 6,
    note1: 6,
    note2: 6,
  }
  const n = codes[id]
  if (n === undefined)
    return portal(
      a,
      t,
      a.zone === 1 &&
        (id === 'north'
          ? !(d.done.includes('q6') && d.done.includes('q7'))
          : id !== 'out' && !d.done.includes('q5')),
    )
  const wait = (d.catchAt[id] || 0) - s.time
  const muted =
    wait > 0 || (id === 'pack' && d.net > 0) || (id === 'moth' && d.rare)
  const color =
    n === 8
      ? s.time % 4000 <= (d.net === 2 ? 2600 : 1500)
        ? '#88ff96'
        : '#ffb476'
      : n === 6
        ? ['#60ebff', '#aaffaa', '#ffcbfd'][Number(id.at(-1))]
        : '#ffde85'
  const w = id === 'heartwood' ? 54 : n === 6 ? 39 : id === 'cache' ? 25 : 32
  ellipse(x, y, 15, 5, '#110f2e70', color, n === 8 ? 1.7 : 0.6)
  c.save()
  if (muted) c.globalAlpha = 0.4
  light(x, y - 15, w, color + 'ab')
  sprite(
    n,
    x,
    y + (n === 8 || n === 10 ? bob - 4 : 1),
    n === 10 ? w + bob * 4 : w,
    w,
  )
  if (id === 'bud' && d.done.includes('q6')) {
    light(x, y - 18, 45, '#ffdf85')
    star(x, y - 21, 9)
  }
  c.restore()
  tag(
    x,
    y + 11,
    wait > 0 ? Math.ceil(wait / 1000) + '秒' : muted ? '已获得' : a.label,
    color,
    n === 6 ? 9 : 7.2,
  )
}
function island(s: Island, t: number) {
  const { hour } = clock(t)
  const dark = Math.min(0.53, Math.max(0, Math.abs(hour - 12) - 5) * 0.21)
  c.fillStyle = 'rgba(10,21,67,' + dark + ')'
  c.fillRect(0, 0, 480, 300)
  if (dark) for (const x of [151, 316]) light(x, 97, 55, '#ffcd7190')
  for (const [j, p] of plots.entries()) {
    const b = s.beds[j]
    ellipse(p.x, p.y, 9.7, 3, b < 0 ? '#a86d37' : '#5e332388')
    if (b === 1 || (b > 1 && b <= s.time)) sprite(15, p.x, p.y + 2, 22)
    else if (b) {
      c.save()
      c.translate(p.x, p.y)
      path(
        'M0 0 Q-8 0 -8 -8 Q-1 -8 0 0 Q0 -11 8 -10 Q7 -3 0 0',
        '#95ce5e',
        '#376635',
      )
      if (b === -1)
        path('M0 -18 Q-7 -10 0 -10 Q7 -10 0 -18', '#75f8ff', '#317aa8')
      c.restore()
    }
  }
  for (const [j, { id, x, y, label }] of spots.entries()) {
    if (j > 7) break
    if ([2, 4, 5, 6, 7].includes(j)) {
      ellipse(x, y, 13, 4, '#221a3b60')
      sprite(
        [0, 0, 4, 0, 2, 0, 1, 3][j],
        x,
        y,
        27,
        j === 2 ? 25 : 26 + Math.sin(t / 310 + x),
      )
    }
    if (j === 5 && s.catUntil && s.catUntil > t) {
      sprite(8, x + 11, y, 15)
      tag(x, y - 34, '只尝一口！')
    }
    if (j < 5) tag(x, y + (j === 3 ? -8 : 9), label)
    if (j === 3 && s.people.some((p) => p.bite)) {
      ellipse(x + 29, y + 4, 8 + Math.sin(t / 160), 3, '#88ffee66', '#fff')
      ellipse(x + 29, y + Math.sin(t / 150) * 2, 2, 3, '#fa5444', '#fff')
    }
  }
  for (const a of spots.filter((a) => a.id.startsWith('tree'))) {
    if (s.regrow[+a.id.slice(4)] <= s.time)
      star(a.x, a.y - 12, 3 + Math.sin(t / 300 + a.x))
  }
  light(gate.x, gate.y - 20, 36, '#66fff7c0')
  tag(gate.x, gate.y + 7, '月潮洞 ›', '#b9fffa', 8.4)
  if (s.tide.lantern) {
    light(202, 121, 36, '#ffd16ac0')
    sprite(5, 202, 133, 37)
  }
  if (s.tide.rare)
    sprite(10, 201 + Math.sin(t / 740) * 12, 106 + Math.cos(t / 330) * 6, 21)
}
function cave(s: Island, z: number, t: number) {
  if (z === 1 && s.tide.secret)
    for (let j = 0; j <= 6; j++)
      ellipse(113 + j * 7, 70 + j * 6, 7, 2.6, '#68ddff86', '#b6fff7')
  if (z === 2) {
    for (let j = 0; j < 20; j++)
      star(
        240 + Math.cos(j * 37) * 10,
        200 - ((j * 89 + t / 19) % 93),
        1.7,
        '#ffca61',
      )
    if (s.tide.passed) light(240, 165, 35, '#ffdb96ce')
  }
  if (z === 4 && s.tide.claimed) {
    light(240, 88, 100, '#fff6adac')
    for (let j = 0; j < 34; j++) {
      const u = (t / 52 + 67 * j) % 220
      const x = 240 + Math.sin(j * 123 + u / 54) * (u * 0.75 + 15)
      c.save()
      c.translate(x, u)
      c.rotate(j + u / 16)
      ellipse(0, 0, 1.2, 2.6, j % 2 ? '#ffbbe2' : '#fff3ba')
      c.restore()
    }
  }
  for (const a of visible(s, z)) station(a, s, t)
}
export function paint(
  ctx: CanvasRenderingContext2D,
  t: number,
  s?: Island,
  i = 0,
  online: boolean[] = [],
  players: Point[] = [],
  moving: boolean[] = [],
) {
  c = ctx
  aspect = Math.min(
    1.1,
    Math.max(0.72, (1.6 * c.canvas.height) / c.canvas.width),
  )
  c.setTransform(c.canvas.width / 480, 0, 0, c.canvas.height / 300, 0, 0)
  c.imageSmoothingEnabled = true
  c.lineJoin = 'round'
  const z = s?.people[i].zone ?? 0
  const atlas = z > 0 && z !== 2
  const bg = s ? (z === 2 ? grove : z ? rooms : isle) : title
  c.fillStyle = '#102439'
  c.fillRect(0, 0, 480, 300)
  if (bg.naturalWidth) {
    const w = bg.naturalWidth / (atlas ? 2 : 1),
      h = bg.naturalHeight / (atlas ? 2 : 1)
    c.drawImage(
      bg,
      atlas ? ((z - 1) % 2) * w + 1 : 1,
      atlas ? Math.floor((z - 1) / 2) * h + 1 : 1,
      w - 2,
      h - 2,
      0,
      0,
      480,
      300,
    )
  }
  if (s) {
    if (z) cave(s, z, t)
    else island(s, t)
    for (const j of players
      .map((_, j) => j)
      .sort((a, b) => players[a].y - players[b].y)) {
      const p = s.people[j],
        { x, y } = players[j]
      if (!online[j] || p.zone !== z) continue
      c.save()
      c.translate(x, y)
      c.scale(aspect * 0.92, 0.92)
      ellipse(0, 0, 14, 4, '#13183280', i === j ? '#fff6ad' : '#8cf8ff', 1)
      player(p, t, moving[j])
      c.restore()
      if (p.pose && !(z === 4 && p.pose === '欢呼'))
        tag(x, y - 46, p.pose, '#fff')
      else if (i === j) star(x, y - 43 + Math.sin(t / 220) * 1.5, 4)
      if (['拥抱', '牵手', '击掌', '合影'].includes(p.pose)) {
        c.save()
        c.translate(x + 12, y - 33 + Math.sin(t / 130) * 2)
        path('M0 0 C-16 -9 -4 -14 0 -8 C4 -14 16 -9 0 0', '#fc6478', '#fff6de')
        c.restore()
      }
      if (s.tide.relay === j) {
        light(x + 11, y - 38, 22, '#ffbf59')
        sprite(12, x + 13, y - 25, 21)
      }
    }
  }
  for (let j = 1; j < 63; j++) {
    const x = (j * 827.31 + Math.sin(t / 1500 + j) * 5) % 480,
      y = 300 - ((j * 259.71 + t / (z ? 93 : 171)) % 300)
    const k = 0.52 + 0.48 * Math.sin(t / 700 + j * 17)
    if (!z && s && x > 37 && x < 440 && y < 242) continue
    c.globalAlpha = k
    if (j % 5 === 0) star(x, y, 2 + k * 1.6)
    else ellipse(x, y, k + 0.12, k + 0.12, z === 4 ? '#ffd2e0' : '#fff3a3')
  }
  c.globalAlpha = 1
}

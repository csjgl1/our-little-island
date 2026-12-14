import {
  g,
  sheet,
  place,
  box,
  rect,
  oval,
  rand,
  bush,
  tree,
  flower,
  person,
  animal,
  wood,
  cream,
  gold,
  line,
  icon,
  heart,
} from './art'
import { sea, building, pier } from './scene'
import {
  type Island,
  type Point,
  trees,
  plots,
  spots,
  clock,
  dist,
  nearest,
} from '../shared/world'
let land: HTMLCanvasElement,
  house: HTMLCanvasElement,
  cafe: HTMLCanvasElement,
  pines: HTMLCanvasElement[]
function terrain() {
  const rng = rand(42)
  for (let x = 20; x < 460; x++) {
    const u = Math.min(1, Math.abs((x - 240) / 200)),
      h = 101 * Math.pow(1 - u ** 2.45, 1 / 2.45)
    const w = Math.sin(x * 0.123) * 1.7 + Math.cos(x * 0.075) * 1.7
    for (const [pad, c] of [
      [19, '#84ffde66'],
      [13, '#afffec88'],
      [6, '#edfff1'],
      [4, '#e5ac69'],
      [2, '#ffd587'],
      [0, '#ffe4a5'],
      [-16, '#dfa75a'],
      [-18, '#83b950'],
      [-20, '#bde76b'],
      [-24, '#9ed85e'],
    ] as const) {
      if ((u >= 1 && pad <= 0) || Math.abs(x - 240) > 200 + pad) continue
      const H = Math.round(
        u === 1
          ? Math.sqrt(pad ** 2 - (Math.abs(x - 240) - 200) ** 2)
          : h + pad + w,
      )
      if (H > 0) rect(x, 146 - H, 1, H * 2, c)
    }
  }
  for (let i = 0; i < 2200; i++) {
    const x = rng() * 360 + 60,
      y = rng() * 157 + 68
    if (
      (Math.abs(x - 240) / 168) ** 2.45 + (Math.abs(y - 146) / 74) ** 2.45 >
      0.99
    )
      continue
    rect(x, y, 1 + rng() * 4, 1, i % 3 ? '#87c953' : '#c4e870')
    if (i % 7 === 0) {
      rect(x + 1, y - 2, 1, 2, '#68b34e')
      rect(x + 3, y - 1, 1, 1, '#68b34e')
    }
  }
  for (let x = 142; x < 384; x += 2) {
    const y = 146 + 4 * Math.sin(x / 30)
    oval(x, y, 12, 9, '#cedc71')
    oval(x, y, 10, 7, '#f5d78b')
  }
  for (const x of [164, 235, 315, 250, 377])
    for (
      let y = x === 250 ? 140 : x === 377 ? 145 : 110;
      y < (x === 250 ? 231 : x === 377 ? 165 : 148);
      y += 2
    )
      oval(x + Math.sin(y * 0.08) * 3, y, 9, 7, '#f5d78b')
  for (let i = 0; i < 280; i++) {
    const x = rng() * 236 + 141,
      y = 146 + 4 * Math.sin(x / 30) + rng() * 12 - 6
    rect(x, y, rng() * 4, 1, i % 2 ? '#e5bd73' : '#ffe9b5')
  }
  for (let i = 0; i < 120; i++) {
    const x = 80 + rng() * 320,
      y =
        146 +
        (i % 2 ? 1 : -1) *
          Math.floor(
            101 * (1 - (Math.abs(x - 240) / 200) ** 2.45) ** (1 / 2.45) -
              rng() * 12,
          )
    rect(x, y, 3, 1, '#f4bc6d')
    if (i % 9 === 0) {
      oval(x, y, 2, 1, '#ef9561')
      rect(x - 1, y - 1, 3, 1, cream)
    }
  }
  for (let j = 0; j < 14; j++) {
    const x = rng() * 305 + 88,
      y = 146 + (j % 2 ? 1 : -1) * (60 - rng() * 17)
    for (let i = 0; i < 6; i++)
      flower(x + rng() * 20, y + rng() * 11, [cream, gold, '#ff7e59'][i % 3])
  }
  for (let i = 0; i < 22; i++)
    bush(113 + i * 12, 74 + Math.cos(i * 0.31) * 8, 9, i + 12)
  for (const x of [110, 201, 272, 356])
    for (let i = 0; i < 3; i++) bush(x, 105 - i * 12, 9, x + i)
  pier(229, 224, 42, 58)
  for (const x of [112, 202]) {
    box(x - 2, 157, 5, 41, '#b27844', wood)
    for (let y = 155; y <= 197; y += 14) {
      box(x - 3, y, 7, 7, '#e6a354', wood)
      rect(x - 2, y, 5, 2, cream)
    }
  }
  for (const { x, y } of plots) {
    box(x - 9, y - 7, 18, 16, '#af663b', '#df9952')
    for (let i = 0; i < 14; i++)
      rect(
        x - 8 + rng() * 14,
        y - 5 + rng() * 12,
        rng() * 4,
        1,
        i % 2 ? '#884c34' : '#d88c4d',
      )
  }
  box(224, 103, 22, 14, '#b86636')
  box(224, 102, 22, 7, '#ed9849')
  rect(225, 103, 20, 2, '#ffca64')
  for (const x of [226, 241]) rect(x, 103, 3, 14, wood)
  box(232, 108, 6, 5, gold)
  rect(234, 110, 2, 2, wood)
  for (let i = 0; i < 6; i++) {
    const x = i * 12 + 266
    line(
      x,
      183 + Math.sin(i * 0.8) * 4,
      x + 12,
      183 + Math.sin((i + 1) * 0.8) * 4,
      wood,
    )
  }
  for (const x of [265, 337]) box(x, 180, 3, 18, '#b16541')
  for (let i = 0; i < 10; i++) {
    const x = 270 + i * 7
    rect(x, 184 + Math.sin(i * 0.46) * 4, 4, 5, [cream, '#ff7150', gold][i % 3])
  }
  for (const x of [281, 318]) {
    for (const y of [196, 209]) box(x - 9, y - 2, 18, 4, '#b66d43')
    box(x - 11, 195, 22, 10, '#f7b269')
    rect(x - 10, 195, 20, 2, cream)
    rect(x - 3, 195, 6, 10, '#fff3cb')
    flower(x, 195, '#ff735a')
  }
}
export function mapScene(
  s: Island,
  i: number,
  online: boolean[],
  t: number,
  players: Point[],
  moving: boolean[],
  w: number,
  h: number,
) {
  if (!land) {
    land = sheet(480, 300, terrain)
    house = sheet(92, 78, () => building(46, 70))
    cafe = sheet(92, 78, () => building(46, 70, true))
    pines = trees.map((_, j) => sheet(50, 62, () => tree(25, 55, j)))
  }
  const me = s.people[i],
    focus = players[i]
  const cx = Math.round(
    Math.max(
      Math.min(240, w / 2 - 5),
      Math.min(Math.max(240, 485 - w / 2), focus.x),
    ),
  )
  const cy = Math.round(
    Math.max(
      Math.min(143, h / 2 - 6),
      Math.min(Math.max(143, 300 - h / 2), focus.y),
    ),
  )
  const ox = Math.round(w / 2 - cx),
    oy = Math.round(h / 2 - cy)
  sea(w, h, -20, t)
  g.save()
  g.translate(ox, oy)
  g.drawImage(land, 0, 0)
  const layer: { y: number; draw: () => void }[] = []
  function add(y: number, draw: () => void) {
    layer.push({ y, draw })
  }
  add(114, () => {
    g.drawImage(house, 118, 43)
    if (s.size > 1) {
      for (let j = 1; j < s.size; j++) {
        const x = 120 + j * 28
        rect(x, 42, 1, 17, wood)
        rect(x + 1, 42, 9, 6, '#ee6354')
        heart(x + 5, 45)
      }
    }
  })
  add(114, () => {
    g.drawImage(cafe, 269, 43)
    for (let j = 1; j < s.level; j++) icon('sun', j === 1 ? 290 : 340, 72, 0.8)
  })
  trees.forEach(([x, y], j) =>
    add(y, () =>
      g.drawImage(
        pines[j],
        x - 25 + Math.round(0.58 * Math.sin(t / 750 + j)),
        y - 55,
      ),
    ),
  )
  for (const [j, { x, y }] of plots.entries()) {
    const b = s.beds[j]
    if (!b) continue
    if (b === -1) {
      oval(x, y, 3, 2, wood)
      rect(x - 1, y - 2, 2, 2, cream)
      continue
    }
    oval(x, y + 1, 8, 5, '#7e4736')
    icon('seed', x, y - 3, 1)
    if (b <= s.time) {
      icon('tomato', x - 3, y - 3, 0.75)
      icon('tomato', x + 3, y - 1, 0.75)
    } else rect(x - 6, y + 6, 12 * (1 - (b - s.time) / 22000), 1, '#98f2ff')
  }
  for (const [j, id] of ['penguin', 'cat', 'duck', 'crab'].entries()) {
    const { x, y } = spots[4 + j]
    const stealing = id === 'cat' && s.catUntil && s.catUntil > t
    const phase = stealing ? Math.sin(((s.catUntil! - t) * Math.PI) / 5200) : 0
    add(y, () =>
      place(x + phase * 26, y - phase * 14, 1, () => {
        animal(id, t)
        if (stealing) icon('fish', -6, -8, 0.8)
      }),
    )
  }
  const pair =
    online.every(Boolean) &&
    me.pose &&
    s.people[1 - i]?.pose === me.pose &&
    dist(players[0], players[1]) < 47
  const pp = players.map(({ x, y }, j) =>
    pair && ['拥抱', '牵手', '击掌', '合影'].includes(me.pose)
      ? {
          x:
            (players[0].x + players[1].x) / 2 +
            (j ? 1 : -1) * (me.pose === '拥抱' ? 5 : 8),
          y: (players[0].y + players[1].y) / 2,
        }
      : { x, y },
  )
  s.people.forEach((p, j) => {
    if (!online[j]) return
    const { x, y } = pp[j]
    add(y, () =>
      place(x, y, 1, () => {
        person(p, t + j * 810, moving[j], moving[j] ? p.face : 0, p.pose)
        if (p.bite) {
          line(7, -8, 20, -29, wood, 2)
          line(21, -29, 28, 9, cream)
          oval(28, 9, 4, 1, cream)
          oval(28, 8 + Math.sin(t / 200), 2, 2, '#e5553b')
          if (p.bite <= s.time) {
            rect(0, -48, 3, 7, gold)
            rect(0, -39, 3, 2, gold)
          }
        }
        if (p.cook?.id === s.order.end) {
          icon('dish' + s.order.dish, 0, -43)
          for (let k = 0; k < 3; k++)
            rect(-6 + k * 5, -36, 4, 2, p.cook.hits > k ? gold : cream)
        } else if (pair) heart(0, -42 + 2 * Math.sin(t / 190))
        else if (j === i) {
          const a = -41 + Math.sin(t / 220)
          for (let k = 0; k < 4; k++)
            rect(k - 3, a + k, 7 - 2 * k, 1, '#fff7cf')
        }
      }),
    )
  })
  layer.sort((a, b) => a.y - b.y).forEach((l) => l.draw())
  const near = nearest(me)
  if (near) {
    const { x, y } = near
    for (const d of [-1, 1])
      for (const e of [-1, 1]) {
        rect(x + 9 * d - (d === 1 ? 3 : 0), y + e * 7, 4, 1, cream)
        rect(x + 9 * d, y + e * 7 - (e === 1 ? 2 : 0), 1, 3, cream)
      }
  }
  const { hour } = clock(s.time)
  const night = Math.max(0, Math.min(1, (Math.abs(hour - 12) - 5) / 2))
  if (night) {
    rect(-ox, -oy, w, h, 'rgba(40,38,100,' + night * 0.53 + ')')
    for (const x of [142, 186, 293, 337, 265, 337, 227, 272]) {
      const y =
        x === 265 || x === 337 ? 181 : x === 227 || x === 272 ? 226 : 101
      const grad = g.createRadialGradient(x, y, 1, x, y, 34)
      grad.addColorStop(0, 'rgba(255,217,103,' + night * 0.82 + ')')
      grad.addColorStop(1, '#ffbe4600')
      g.fillStyle = grad
      g.fillRect(x - 34, y - 34, 68, 68)
    }
  }
  for (let j = 0; j < 20; j++) {
    const x = 93 + j * 16 + Math.sin(t / 1100 + j) * 8,
      y = 132 + Math.sin(t / 2300 + j * 7) * 69
    if (j % 2 === 0) {
      const X = j * 16 + 90,
        Y = 204 + Math.sin(j) * 9
      const w = Math.round(Math.sin(t / 675 + j))
      line(X, Y, X + w, Y - 4, '#4ea151')
      rect(X + w - 1, Y - 5, 3, 2, j % 4 ? cream : '#ff8293')
    }
    if (night > 0.4) rect(x, y, 2, 2, '#ffff85')
    else if (j % 3 === 0) {
      rect(x, y, 2, 2, cream)
      rect(x - 2, y - Math.sin(t / 70), 2, 2, '#ff9969')
    }
  }
  g.restore()
  return { ox, oy }
}

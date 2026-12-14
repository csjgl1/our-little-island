import { gate, type Tide } from './tide.ts'
export interface Point {
  x: number
  y: number
}
export type Look = { hair: number; skin: number; dress: number }
export const goods = {
  tomato: '番茄',
  fish: '银鳍鱼',
  sauce: '番茄酱',
  wood: '木材',
  pearl: '月光珠',
  sock: '落单的袜子',
  shrimp: '星虾',
  morel: '蜜菇',
}
export type Item = keyof typeof goods
export type Bag = Record<Item, number>
export const items = Object.keys(goods) as Item[]
export const recipes: {
  name: string
  cost: Partial<Bag>
  price: number
  stage: string[]
}[] = [
  {
    name: '番茄浓汤',
    cost: { tomato: 2 },
    price: 26,
    stage: ['切块', '搅拌', '装盘'],
  },
  {
    name: '香煎银鳍',
    cost: { fish: 1 },
    price: 34,
    stage: ['改刀', '翻面', '装盘'],
  },
  {
    name: '茄汁烤鱼',
    cost: { sauce: 1, fish: 1 },
    price: 68,
    stage: ['刷酱', '炙烤', '摆盘'],
  },
  {
    name: '星虾焗蜜菇',
    cost: { shrimp: 1, morel: 1 },
    price: 118,
    stage: ['剥壳', '煎香', '焗烤'],
  },
]
export const furniture = [
  '小木床',
  '绿绒椅',
  '向日葵',
  '圆桌',
  '贝壳灯',
  '樱桃柜',
]
export const poses = ['击掌', '拥抱', '牵手', '跳舞', '合影', '欢呼']
export interface Player extends Point, Look {
  zone: number
  name: string
  bag: Bag
  face: number
  pose: string
  until: number
  bite: number
  cook: null | { id: number; start: number; hits: number; last: number }
}
export interface Island {
  tide: Tide
  code: string
  time: number
  coins: number
  store: Bag
  people: Player[]
  beds: number[]
  regrow: number[]
  level: number
  size: number
  floor: number
  decor: number[]
  served: number
  combo: number
  review: string
  catUntil?: number
  order: { dish: number; end: number; guest: number }
}
export const guests = ['胖橘监督员', '鸭鸭建筑师', '企鹅阿墨', '蟹老板阿钳']
export const price: Bag = {
  tomato: 4,
  fish: 10,
  wood: 3,
  sauce: 12,
  pearl: 60,
  sock: 5,
  shrimp: 24,
  morel: 15,
}
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const trees = [
  [95, 115],
  [70, 149],
  [110, 86],
  [231, 79],
  [264, 76],
  [383, 112],
  [412, 149],
  [363, 200],
  [336, 211],
  [54, 175],
]
export const plots = Array.from({ length: 8 }, (_, i) => ({
  x: 78 + 23 * (i % 4),
  y: 168 + 21 * Math.floor(i / 4),
}))
export const spots = [
  { x: 164, y: 120, label: '小屋', id: 'home' },
  { x: 315, y: 120, label: '餐厅', id: 'kitchen' },
  { x: 235, y: 123, label: '仓库', id: 'store' },
  { x: 250, y: 264, label: '钓鱼', id: 'fish' },
  { x: 377, y: 163, label: '商店', id: 'shop' },
  { x: 282, y: 146, label: '胖橘', id: 'cat' },
  { x: 116, y: 126, label: '阿鸭', id: 'duck' },
  { x: 308, y: 230, label: '阿钳', id: 'crab' },
  ...plots.map((p, i) => ({ ...p, label: '菜地', id: 'plot' + i })),
  ...trees.map(([x, y], i) => ({ x, y: y + 6, label: '采集', id: 'tree' + i })),
  gate,
]
export const spot = (id: string) => spots.find((s) => s.id === id)
export const nearest = (p: Point) =>
  spots
    .filter((s) => reachable(p, s.id))
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
export function reachable(p: Point, id: string) {
  if ('zone' in p && p.zone) return false
  const s = spot(id)
  return (
    s && dist(p, s) < (id.startsWith('plot') ? 16 : id === 'fish' ? 26 : 23)
  )
}
export const coast = (x: number, y: number) =>
  Math.pow(Math.abs((x - 240) / 200), 2.45) +
  Math.pow(Math.abs((y - 146) / 101), 2.45) +
  0.027 * Math.sin(x * 0.123) +
  0.025 * Math.sin(y * 0.144) +
  0.028 * Math.cos(x * 0.075 + y * 0.041)
export function walkable(x: number, y: number) {
  if (x >= 233 && x <= 267 && y >= 210 && y <= 277) return true
  if (coast(x, y) > 0.94) return false
  if (y > 65 && y < 114 && (Math.abs(x - 164) < 36 || Math.abs(x - 315) < 37))
    return false
  if (Math.abs(x - 235) < 12 && y > 106 && y < 119) return false
  return !trees.some(
    ([tx, ty]) => Math.abs(x - tx) < 8 && Math.abs(y - ty + 3) < 8,
  )
}
// A short grid search is only needed on tap. Both input modes pass through the same collision rules.
export function route(start: Point, end: Point, pass = walkable) {
  const q = [{ x: start.x, y: start.y, prev: -1 }],
    seen = new Set<number>()
  let best = 0
  for (let i = 0; i < q.length; i++) {
    const a = q[i]
    if (dist(a, end) < dist(q[best], end)) best = i
    if (dist(a, end) < 4) break
    for (const [dx, dy] of [
      [4, 0],
      [-4, 0],
      [0, 4],
      [0, -4],
      [4, 4],
      [4, -4],
      [-4, 4],
      [-4, -4],
    ]) {
      const x = a.x + dx,
        y = a.y + dy,
        key = Math.round(x) + Math.round(y) * 500
      if (
        !seen.has(key) &&
        pass(x, y) &&
        pass(a.x + dx / 2, a.y + dy / 2) &&
        (!dx || !dy || (pass(x, a.y) && pass(a.x, y)))
      ) {
        seen.add(key)
        q.push({ x, y, prev: i })
      }
    }
  }
  const path: Point[] = []
  while (best > 0) {
    path.push(q[best])
    best = q[best].prev
  }
  return path.reverse()
}
export function meter(ms: number) {
  return (1 - Math.cos((ms * Math.PI) / 900)) / 2
}
export const dayLength = 480000
export function clock(t: number) {
  const minutes = (480 + Math.floor((t / dayLength) * 1440)) % 1440
  return {
    day: Math.floor((t + dayLength / 3) / dayLength) + 1,
    hour: minutes / 60,
    text: [Math.floor(minutes / 60), minutes % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':'),
  }
}

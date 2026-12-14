import type { Island, Player, Point } from './world.ts'
export type Site = Point & { id: string; label: string; zone: number }
export const regions = [
  '晴帆岛',
  '双瀑前庭',
  '琥珀菌林',
  '回声神殿',
  '繁星树心',
]
export const bells = ['露', '叶', '月']
export const questNames = [
  '采一篮番茄',
  '出海抛竿',
  '分享食材',
  '第一份订单',
  '前往双瀑',
  '开启双生石',
  '传递萤火',
  '合奏月歌',
  '唤醒繁星树',
  '点亮家园',
]
export const questText = [
  '点左下方红番茄收获，再点空地播种、浇水。22 秒成熟。',
  '点南边木栈桥抛竿。出现「收竿」时，点右下按钮。',
  '点两栋房子中间的木箱，存入任意物品。两人均可取用。',
  '点红顶餐厅。绿区内点三次操作按钮上菜，食材可用公仓里的。',
  '和搭档各自点岛上东侧「月潮洞」。可随时单独出入。',
  '前庭左右各有一枚石印。两人分站日、月石印，同时停留 1.5 秒。',
  '从前庭左边进菌林。一人取火，两人分站接力台两端，持火者交棒，另一人送到花苞。',
  '从前庭右边进神殿。一人停在乐谱台读谱，告诉另一人按顺序敲响三种钟。',
  '两枚花瓣归位后，从前庭中央进入树心。两人一起靠近树下的宝箱，打开它。',
  '回到海岛蓝顶小屋，用星砂造一盏庭灯。餐厅可加开洞窟特餐。',
]
export type Tide = {
  done: string[]
  sand: number
  lantern: boolean
  found: boolean
  net: number
  rare: boolean
  catchAt: Record<string, number>
  relay: number
  passed: boolean
  expires: number
  score: number[]
  notes: number
  hold: number
  secret: boolean
  claimed: boolean
}
export function fresh(): Tide {
  return {
    done: [],
    sand: 0,
    lantern: false,
    found: false,
    net: 0,
    rare: false,
    catchAt: {},
    relay: -1,
    passed: false,
    expires: 0,
    score: [],
    notes: 0,
    hold: 0,
    secret: false,
    claimed: false,
  }
}
export function sites(
  zone: number,
  list: [string, string, number, number][],
): Site[] {
  return list.map(([id, label, x, y]) => ({ id, label, x, y, zone }))
}
export const gate = sites(0, [['gate', '月潮洞', 415, 119]])[0]
export const caverns = [
  ...sites(1, [
    ['out', '回岛', 240, 246],
    ['sun', '日印', 154, 175],
    ['luna', '月印', 326, 175],
    ['west', '菌林', 78, 151],
    ['east', '神殿', 402, 151],
    ['north', '树心', 240, 108],
    ['glint', '微光', 158, 104],
    ['cache', '暗格', 113, 70],
    ['shrimp', '星虾', 284, 212],
  ]),
  ...sites(2, [
    ['back2', '前庭', 240, 242],
    ['spark', '取火', 95, 152],
    ['pass', '交棒', 207, 174],
    ['receive', '接力', 273, 174],
    ['bud', '花苞', 380, 150],
    ['morel', '蜜菇', 146, 214],
    ['pack', '遗物', 323, 220],
  ]),
  ...sites(3, [
    ['back3', '前庭', 240, 246],
    ['reader', '读谱', 101, 168],
    ['note0', '露', 209, 129],
    ['note1', '叶', 295, 191],
    ['note2', '月', 375, 126],
    ['moth', '月羽蝶', 164, 214],
  ]),
  ...sites(4, [
    ['back4', '前庭', 149, 228],
    ['heartwood', '星匣', 240, 147],
    ['return', '回岛', 331, 228],
    ['gold', '金星虾', 116, 144],
    ['dew', '蜜菇', 363, 150],
  ]),
]
export const site = (id: string) =>
  id === 'gate' ? gate : caverns.find((p) => p.id === id)
export const nearSite = (p: Player, id: string, r = 19) => {
  const a = site(id)
  return !!a && p.zone === a.zone && Math.hypot(p.x - a.x, p.y - a.y) <= r
}
export function visible(s: Island, z: number) {
  return caverns.filter(
    (a) =>
      a.zone === z &&
      (a.id !== 'cache' || s.tide.secret) &&
      !(a.id === 'glint' && s.tide.secret),
  )
}
export function floor(zone: number, secret: boolean, x: number, y: number) {
  if (zone === 1 && y < 92 && !secret) return false
  if (
    zone === 1 &&
    secret &&
    y >= 60 &&
    y <= 132 &&
    Math.abs(x - (y + 43)) < 19
  )
    return true
  if (zone === 2 && Math.abs(x - 240) < 10 && y < 217) return false
  return Math.pow((x - 240) / 186, 2) + Math.pow((y - 174) / 92, 2) <= 1
}
export function chapter(s: Island) {
  const a = s.tide
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((j) => a.done.includes('q' + j))
}
export function task(s: Island, p: Player, online: boolean[], melody: string) {
  const a = s.tide,
    z = p.zone
  if (!z) {
    const n = chapter(s).indexOf(false)
    return n < 0
      ? a.rare
        ? '旅程圆满 · 夜里来赏星灯吧'
        : '星灯已亮 · 再去捕捉月羽蝶吧'
      : questNames[n] + '  ·  点此查看'
  }
  if (z === 1)
    return !a.done.includes('q5')
      ? online.filter(Boolean).length === 2 &&
        s.people.every((b) => b.zone === 1)
        ? '各站一枚日月石印 · ' + Math.floor(a.hold / 15) + '%'
        : '等搭档一起进入前庭，分站两印'
      : !a.done.includes('q6') || !a.done.includes('q7')
        ? '两人同行 · 菌林 ' +
          (a.done.includes('q6') ? '✓' : '○') +
          '　神殿 ' +
          (a.done.includes('q7') ? '✓' : '○')
        : '双瓣齐聚 · 前往树心'
  if (z === 2)
    return a.done.includes('q6')
      ? '琥珀瓣已入袋 · 返回前庭'
      : a.relay < 0
        ? '一人取火，另一人站接力台'
        : (a.passed ? '接火者去点花苞' : '两人分站两台，持火者点交棒') +
          ' · ' +
          Math.ceil((a.expires - s.time) / 1000) +
          '秒'
  if (z === 3)
    return a.done.includes('q7')
      ? '月音瓣已入袋 · 返回前庭'
      : melody
        ? '告诉搭档：' + melody + '　' + a.notes + '/4'
        : '一人站读谱台，另一人敲钟 ' + a.notes + '/4'
  return a.claimed
    ? '星树苏醒 · 回家造灯、开特餐'
    : '两人靠近星匣 · 一同唤醒星树'
}

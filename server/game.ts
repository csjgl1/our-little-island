import { fresh } from '../shared/tide.ts'
import { mark, explore } from './tide.ts'
import {
  type Island,
  type Player,
  type Bag,
  type Item,
  items,
  goods,
  price,
  furniture,
  poses,
  recipes,
  plots,
  trees,
  reachable,
  dist,
  meter,
} from '../shared/world.ts'
export const bag = (): Bag => ({
  fish: 0,
  shrimp: 0,
  morel: 0,
  tomato: 0,
  sauce: 0,
  wood: 0,
  sock: 0,
  pearl: 0,
})
export const newIsland = (code: string): Island => ({
  code,
  tide: fresh(),
  time: 0,
  coins: 80,
  store: { ...bag(), tomato: 2 },
  people: [],
  beds: plots.map((_, i) => [1, 1, -1, 0, 1, 0, -1, 0][i]),
  regrow: trees.map(() => 0),
  level: 1,
  size: 1,
  floor: 0,
  decor: [0, -1, 2, -1, 1, 3, -1, -1],
  served: 0,
  combo: 0,
  review: '胖橘已经洗好爪子，等开饭啦。',
  order: { dish: 0, end: 90000, guest: 0 },
})
export function player(name: string, i: number): Player {
  return {
    name,
    zone: 0,
    x: 219 + i * 25,
    y: 159,
    face: 0,
    skin: i,
    dress: i,
    hair: i,
    bag: { ...bag(), tomato: 2, fish: 1, wood: 2 },
    pose: '',
    until: 0,
    bite: 0,
    cook: null,
  }
}
export function order(s: Island, success = false) {
  if (!success) s.combo = 0
  s.order = {
    guest: (s.order.guest + 1) % 4,
    dish: s.order.dish === 3 ? 0 : (s.order.dish + 1) % (s.level > 1 ? 3 : 2),
    end: s.time + 90000,
  }
}
export function tick(s: Island, ms: number) {
  s.time += ms
  if (s.time >= s.order.end) order(s)
  for (const p of s.people) {
    if (p.bite && s.time > p.bite + 3800) {
      p.bite = 0
      p.pose = '空竿'
      p.until = s.time + 1500
    }
    if (p.until < s.time) p.pose = ''
  }
}
const valid = (i: number, max: number) =>
  Number.isInteger(i) && i >= 0 && i < max
export function action(
  s: Island,
  i: number,
  online: boolean[],
  a: { kind: string; id?: string; n?: number; m?: number; value?: number },
) {
  const { kind, id = '', n = -1, m = -1, value = -1 } = a,
    p = s.people[i],
    other = s.people[1 - i],
    t = s.time
  const at = (key: string) => reachable(p, key)
  const animate = (pose: string, duration = 1600) => {
    p.pose = pose
    p.until = t + duration
  }
  const pay = (coins: number, wood = 0) => {
    if (s.coins < coins || p.bag.wood + s.store.wood < wood) return false
    s.coins -= coins
    const used = Math.min(p.bag.wood, wood)
    p.bag.wood -= used
    s.store.wood -= wood - used
    return true
  }
  if (![n, m, value].every(Number.isSafeInteger)) return '请重新选择操作'
  const item = items[n]
  const far = '再靠近一点吧'
  if (kind === 'look' && valid(n, 3) && valid(m, 4) && valid(value, 6)) {
    p.skin = n
    p.hair = m
    p.dress = value
    return '换好啦！'
  }
  if (kind === 'pose' && valid(n, poses.length)) {
    if (n < 5) {
      if (!online[1 - i] || p.zone !== other.zone || dist(p, other) > 46)
        return '请两个人靠近一些'
      other.pose = poses[n]
      other.until = t + 3800
    }
    animate(poses[n], 3800)
    return poses[n] + '！'
  }
  if (kind === 'net') {
    if (s.tide.net !== 1 || s.tide.sand < 2) return '需要菌林捕网和 2 星砂'
    s.tide.net = 2
    s.tide.sand -= 2
    return '月光捕网 · 能捕捉月羽蝶，星虾产量增加'
  }
  if (kind === 'lantern' && at('home')) {
    if (!s.tide.claimed || s.tide.lantern || s.tide.sand < 3)
      return '需要唤醒星树和 3 星砂'
    mark(s, 9)
    s.tide.lantern = true
    s.tide.sand -= 3
    return '点亮了一盏来自树心的灯'
  }
  if (kind === 'use' && typeof id === 'string') {
    if (p.zone || id === 'gate') return explore(s, i, online, id)
    if (!at(id)) return far
    if (id.startsWith('plot')) {
      const j = Number(id.slice(4)),
        b = s.beds[j]
      if (!b) {
        s.beds[j] = -1
        animate('播种')
        return '播下番茄种子，再浇一点水吧'
      }
      if (b === -1) {
        s.beds[j] = t + 22000
        animate('浇水')
        return '水分充足，22 秒后成熟'
      }
      if (b > t) return '再晒 ' + Math.ceil((b - t) / 1000) + ' 秒太阳'
      mark(s, 0)
      const giant = Math.random() < 0.14
      s.beds[j] = 0
      p.bag.tomato += giant ? 6 : 2
      animate(giant ? '巨型番茄' : '欢呼')
      return giant ? '巨无霸番茄！番茄 +6' : '番茄 +2'
    }
    if (id.startsWith('tree')) {
      const j = Number(id.slice(4))
      if (s.regrow[j] > t)
        return '树枝还要长 ' + Math.ceil((s.regrow[j] - t) / 1000) + ' 秒'
      s.regrow[j] = t + 35000
      p.bag.wood += 2
      animate('采集')
      return '捡到木材 +2'
    }
    if (id === 'fish') {
      if (!p.bite) {
        p.bite = t + 1500 + Math.random() * 2600
        return '抛竿啦，等浮标下沉再收竿'
      }
      if (t < p.bite) return '别急，鱼还在闻味道'
      p.bite = 0
      mark(s, 1)
      const r = Math.random(),
        k: Item = r < 0.12 ? 'sock' : r < 0.21 ? 'pearl' : 'fish'
      p.bag[k]++
      animate(k === 'sock' ? '喷嚏' : '欢呼')
      return k === 'sock' ? '谁把袜子腌海里了？袜子 +1' : goods[k] + ' +1'
    }
    if (id === 'cat') {
      animate('喵')
      return '胖橘：“鱼熟了吗？我只检查一口。”'
    }
    if (id === 'duck') return '阿鸭：“进小屋找我扩建，工钱按嘎计算。”'
    if (id === 'crab') {
      animate('夹到啦', 2200)
      return '阿钳：“你踩到我家屋顶了！”'
    }
  }
  if (kind === 'sell' && valid(n, items.length)) {
    if (!at('shop')) return far
    if (!p.bag[item]) return '背包里没有啦'
    p.bag[item]--
    s.coins += price[item]
    return '阿墨收下了' + goods[item] + '，金币 +' + price[item]
  }
  if ((kind === 'take' || kind === 'give') && valid(n, items.length)) {
    if (!at('store')) return far
    const [src, dst] = kind === 'take' ? [s.store, p.bag] : [p.bag, s.store]
    if (!src[item]) return '已经拿完啦'
    if (kind === 'give') mark(s, 2)
    src[item]--
    dst[item]++
    return (kind === 'take' ? '取出' : '存入') + goods[item]
  }
  if (kind === 'sauce') {
    if (p.bag.tomato < 2) return '背包需要 2 个番茄'
    p.bag.tomato -= 2
    p.bag.sauce++
    return '制成番茄酱 +1'
  }
  if (kind === 'cancel') {
    p.cook = null
    return '食材留着下次用'
  }
  if (['upgrade', 'start', 'hit', 'special'].includes(kind)) {
    if (!at('kitchen')) return far
    if (kind === 'upgrade') {
      if (s.level >= 3) return '已经满级'
      if (n !== s.level || !pay(80 * s.level, 3))
        return '升级需要足够的金币和木材'
      s.level++
      return s.level === 2
        ? '解锁茄汁烤鱼，火候更好掌控啦'
        : '大师灶台，火候范围加宽'
    }
    if (kind === 'special') {
      if (
        s.order.dish === 3 ||
        s.people.some((v, j) => online[j] && v.cook?.id === s.order.end)
      )
        return '先完成当前料理吧'
      if (!(s.store.shrimp + p.bag.shrimp && s.store.morel + p.bag.morel))
        return '需要星虾和蜜菇各一份'
      s.order = { dish: 3, end: t + 91000, guest: 0 }
      return '胖橘预订了一份洞窟特餐'
    }
    const r = recipes[s.order.dish]
    const canCook = Object.entries(r.cost).every(
      ([key, count]) => p.bag[key as Item] + s.store[key as Item] >= count,
    )
    if (kind === 'start') {
      if (!canCook) return '背包和公共仓库的食材还不够'
      if (p.cook && p.cook.id === s.order.end) return '继续烹饪'
      p.cook = { id: s.order.end, start: t, hits: 0, last: -999 }
      return '指针进入绿色区域时按下按钮'
    }
    const c = p.cook
    if (!c || c.id !== s.order.end) {
      p.cook = null
      return '订单已更换，食材已保留'
    }
    if (t - c.last < 280) return '稍等一下'
    c.last = t
    if (Math.abs(meter(t - c.start) - 0.5) > 0.25 + s.level * 0.055) {
      animate('焦了')
      return '脸上沾了点锅灰，再试一次！'
    }
    c.hits++
    if (c.hits < 3) return '火候刚好！'
    p.cook = null
    if (!canCook) return '食材刚被取走，补充后再试'
    for (const [key, count] of Object.entries(r.cost)) {
      const k = key as Item,
        used = Math.min(count, p.bag[k])
      p.bag[k] -= used
      s.store[k] -= count - used
    }
    s.combo++
    mark(s, 3)
    s.served++
    const stars = s.order.end - t > 30000 ? 5 : 4,
      reward = r.price + Math.min(5, s.combo - 1) * 5
    s.coins += reward
    s.review =
      stars +
      ' 星 · ' +
      (stars === 5 ? '“连盘子都想舔干净！”' : '“差点赶不上船，好吃！”')
    if (s.order.dish !== 0 && Math.random() < 0.25) {
      s.catUntil = t + 5200
      s.review += ' 胖橘叼走了试吃鱼！'
    }
    order(s, true)
    animate('欢呼')
    return r.name + ' 上桌！金币 +' + reward
  }
  if (['buy', 'move', 'expand', 'floor'].includes(kind)) {
    if (!at('home')) return far
    if (kind === 'expand') {
      if (s.size >= 3) return '已扩建到最大'
      if (s.size !== n || !pay(100 * s.size, 5))
        return '扩建需要足够的金币和木材'
      s.size++
      s.decor.push(-1, -1, -1, -1)
      return '阿鸭又盖好了一排房间！'
    }
    if (kind === 'floor') {
      s.floor = (s.floor + 1) % 3
      return '换好地板啦'
    }
    if (!valid(n, s.decor.length) || s.decor[n] !== -1) return '这里已摆了家具'
    if (
      kind === 'move' &&
      valid(m, s.decor.length) &&
      s.decor[m] === value &&
      value >= 0
    ) {
      s.decor[n] = value
      s.decor[m] = -1
      return '搬好啦'
    }
    if (kind === 'buy' && valid(m, furniture.length)) {
      if (!pay(18, 1)) return '需要 18 金币和 1 木材'
      s.decor[n] = m
      return '摆好了' + furniture[m]
    }
  }
  return '操作已变化，请再试一次'
}

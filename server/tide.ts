import { fresh, nearSite, visible, floor } from '../shared/tide.ts'
import { walkable, type Island, type Player } from '../shared/world.ts'

export function restore(s: Island) {
  s.tide ??= fresh()
  for (const b of [s.store, ...s.people.map((p) => p.bag)]) {
    b.shrimp ??= 0
    b.morel ??= 0
  }
  for (const p of s.people) {
    p.zone ??= 0
    if (!p.zone && !walkable(p.x, p.y)) Object.assign(p, { x: 219, y: 159 })
  }
  const a = s.tide
  if (!a.score.length) {
    const notes = [0, 1, 2]
    for (let j = 0; j < 4; j++) {
      const options = notes.filter((n) =>
        j < 3 ? !a.score.includes(n) : n !== a.score.at(-1),
      )
      a.score.push(options[Math.floor(Math.random() * options.length)])
    }
  }
  resetRelay(s)
  a.hold = 0
  a.notes = 0
}
export function mark(s: Island, q: number) {
  const k = 'q' + q
  if (s.tide.done.includes(k)) return false
  s.tide.done.push(k)
  return true
}
export const ground = (s: Island, p: Player) =>
  p.zone
    ? (x: number, y: number) => floor(p.zone, s.tide.secret, x, y)
    : walkable

function resetRelay(s: Island) {
  const a = s.tide
  a.relay = -1
  a.expires = 0
  a.passed = false
}

export function mechanisms(s: Island, online: boolean[], dt: number) {
  const a = s.tide
  const pair = (z: number) =>
    s.people.length === 2 && s.people.every((p, j) => online[j] && p.zone === z)
  if (!pair(2) || a.expires <= s.time) resetRelay(s)
  if (!pair(3) || !s.people.some((p) => nearSite(p, 'reader'))) a.notes = 0
  if (a.done.includes('q5')) return false
  if (
    pair(1) &&
    ['sun', 'luna'].every((id) => s.people.some((p) => nearSite(p, id)))
  )
    a.hold += dt
  else a.hold = 0
  if (a.hold < 1500) return false
  a.sand += 2
  return mark(s, 5)
}
export function explore(s: Island, i: number, online: boolean[], id: string) {
  const a = s.tide,
    p = s.people[i],
    other = s.people[1 - i],
    t = s.time
  const together = online[1 - i] && other?.zone === p.zone
  const warp = (zone: number, x: number, y: number, msg: string) => {
    Object.assign(p, { zone, x, y, bite: 0, cook: null, pose: '', face: 0 })
    mechanisms(s, online, 0)
    return msg
  }
  if (
    !nearSite(p, id) ||
    (p.zone && !visible(s, p.zone).some((v) => v.id === id))
  )
    return '再靠近一点吧'
  switch (id) {
    case 'gate':
      mark(s, 4)
      return warp(1, 221 + i * 38, 207, '双瀑前庭 · 石印上刻着两个人的脚印')
    case 'out':
    case 'return':
      return warp(0, 364 + i * 24, 139, '带着星光回家啦')
    case 'sun':
    case 'luna':
      return a.done.includes('q5')
        ? '左右两扇石门都开了'
        : '站稳了，等搭档踩住另一枚石印'
    case 'west':
    case 'east':
      if (!a.done.includes('q5')) return '先一起点亮日月双印'
      return warp(
        id === 'west' ? 2 : 3,
        220 + i * 40,
        230,
        id === 'west'
          ? '琥珀菌林 · 让萤火飞过裂谷'
          : '回声神殿 · 石钟在等一首月歌',
      )
    case 'north':
      if (!['q6', 'q7'].every((k) => a.done.includes(k)))
        return '还缺菌林或神殿的花瓣'
      return warp(4, 214 + i * 52, 212, '繁星树心 · 星树将记得你们的名字')
    case 'back2':
    case 'back3':
    case 'back4':
      return warp(
        1,
        id === 'back2' ? 116 : id === 'back3' ? 364 : 225 + i * 30,
        149,
        '回到双瀑前庭',
      )
    case 'glint':
      a.secret = true
      return '瀑布后亮起一串脚印…'
    case 'cache':
      if (a.found) return '一张纸条：别告诉阿钳我的藏身处。——胖橘'
      a.found = true
      a.sand += 3
      s.store.pearl++
      return '胖橘的秘密储蓄 · 星砂 +3，公仓月光珠 +1'
    case 'spark':
    case 'pass':
    case 'receive':
    case 'bud':
      if (a.done.includes('q6')) return '琥珀花已经盛开'
      if (!together) return '需要两人都在菌林'
      if (id === 'spark') {
        if (a.relay !== -1 && a.expires > t) return '萤火已经有人照顾了'
        a.relay = i
        a.passed = false
        a.expires = t + 40000
        return '手心暖暖的，去裂谷左边交棒'
      }
      if (id === 'receive') return '站在这里，让持火的搭档点交棒'
      if (a.expires <= t || a.relay !== i) return '需要手持萤火'
      if (id === 'pass') {
        if (a.passed || !nearSite(other, 'receive'))
          return '请搭档在对岸的接力台等候'
        a.relay = 1 - i
        a.passed = true
        return '萤火飞向了搭档！快让它去花苞'
      }
      if (!a.passed) return '花苞需要两个人的温度，先交棒吧'
      mark(s, 6)
      resetRelay(s)
      a.sand += 2
      return '琥珀瓣绽放 · 星砂 +2'
    case 'reader':
      return a.done.includes('q7')
        ? '乐谱安静了下来'
        : '看上面的谱子，告诉搭档敲钟顺序'
    case 'note0':
    case 'note1':
    case 'note2':
      if (a.done.includes('q7')) return '钟声还在回荡'
      if (!together || !nearSite(other, 'reader'))
        return '搭档需要一直站在读谱台'
      if (a.score[a.notes] !== Number(id.at(-1))) {
        a.notes = 0
        return '音符打了个喷嚏！从头再来吧'
      }
      if (++a.notes < 4) return '清脆的回声 · ' + a.notes + ' / 4'
      mark(s, 7)
      a.sand += 2
      return '月音瓣绽放 · 星砂 +2'
    case 'heartwood':
      if (a.claimed) return '星匣里留着两颗星星的倒影'
      if (
        !together ||
        !nearSite(other, id) ||
        !['q6', 'q7'].every((k) => a.done.includes(k))
      )
        return '等搭档也走到星匣旁'
      mark(s, 8)
      a.claimed = true
      a.sand += 4
      s.coins += 100
      s.store.shrimp += 2
      s.store.morel += 2
      s.people.forEach((v, j) =>
        Object.assign(v, {
          x: 214 + 52 * j,
          y: 159,
          pose: '欢呼',
          until: t + 4200,
        }),
      )
      return '金币 +100 · 星砂 +4 · 公仓星虾、蜜菇各 +2'
    case 'pack':
      if (a.net) return '捕网已经在共用背包里啦'
      a.net = 1
      return '获得捕网！打开背包用星砂升级'
    case 'moth':
      if (a.rare) return '小蝶已经跟着你们回家啦'
      if (a.net < 2) return '先在菌林找捕网，再用背包升级'
      a.rare = true
      s.store.pearl += 2
      return '月羽蝶跟你回家了！公仓月光珠 +2'
    case 'shrimp':
    case 'gold':
    case 'morel':
    case 'dew': {
      const next = a.catchAt[id] || 0
      if (next > t) return '再等 ' + Math.ceil((next - t) / 1000) + ' 秒'
      const shrimp = id === 'shrimp' || id === 'gold'
      if (shrimp) {
        if (!a.net) return '菌林右下有一把捕网'
        const open = Math.floor(t % 4000)
        if (open > (a.net === 2 ? 2600 : 1500))
          return '等光圈变绿，再点右下角捕捉'
      }
      const count =
        (id === 'gold' || id === 'dew' ? 2 : 1) +
        (shrimp && a.net === 2 ? 1 : 0)
      a.catchAt[id] = t + 18000
      p.bag[shrimp ? 'shrimp' : 'morel'] += count
      return (shrimp ? '星虾' : '蜜菇') + ' +' + count
    }
  }
  return '这里很安静'
}

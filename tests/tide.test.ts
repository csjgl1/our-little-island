import { test } from 'node:test'
import assert from 'node:assert/strict'
import { action, newIsland, player } from '../server/game.ts'
import { mechanisms, restore } from '../server/tide.ts'
import { floor, site } from '../shared/tide.ts'
import { spot } from '../shared/world.ts'

function pair() {
  const s = newIsland('TIDES2')
  const a = player('红', 0),
    b = player('蓝', 1)
  s.people = [a, b]
  restore(s)
  const online = [true, true]
  function use(i: number, id: string) {
    const pos = site(id)!
    Object.assign(s.people[i], { x: pos.x, y: pos.y, zone: pos.zone })
    return action(s, i, online, { kind: 'use', id })
  }
  return { s, a, b, online, use }
}
test('legacy save gains default zones, items and quest state without replacing existing progress', () => {
  const { s, a } = pair()
  s.coins = 647
  s.store.wood = 31
  a.bag.pearl = 11
  s.served = 13
  const old = JSON.parse(JSON.stringify(s))
  delete old.tide
  for (const p of old.people) delete p.zone
  for (const bag of [old.store, ...old.people.map((p: typeof a) => p.bag)]) {
    delete bag.shrimp
    delete bag.morel
  }
  restore(old)
  assert.equal(old.tide.score.length, 4)
  assert.equal(new Set(old.tide.score).size, 3)
  assert.equal(old.people[1].zone, 0)
  assert.deepEqual(old.people, s.people)
  assert.deepEqual(old.store, s.store)
  assert.equal(old.coins, 647)
  assert.equal(old.served, 13)
  old.tide.done.push('q5')
  restore(old)
  assert.deepEqual(old.tide.done, ['q5'])
})
test('both seal occupants must remain online, locks and hidden road are enforced', () => {
  const { s, a, b, use, online } = pair()
  use(0, 'west')
  assert.equal(a.zone, 1)
  use(0, 'north')
  assert.equal(a.zone, 1)
  assert.equal(floor(1, false, 113, 70), false)
  use(0, 'cache')
  assert.equal(s.tide.found, false)
  use(1, 'glint')
  assert.ok(floor(1, s.tide.secret, 113, 70))
  use(0, 'cache')
  use(1, 'cache')
  assert.equal(s.store.pearl, 1)
  use(0, 'sun')
  use(1, 'sun')
  mechanisms(s, online, 2000)
  assert.equal(s.tide.hold, 0)
  use(1, 'luna')
  mechanisms(s, online, 1400)
  mechanisms(s, [true, false], 100)
  assert.equal(s.tide.hold, 0)
  assert.ok(mechanisms(s, online, 1500))
  assert.ok(!mechanisms(s, online, 2000))
  assert.equal(s.tide.sand, 5)
  b.zone = 0
  Object.assign(a, { x: spot('store')!.x, y: spot('store')!.y })
  action(s, 0, online, { kind: 'give', n: 0 })
  assert.equal(s.store.tomato, 2)
})
test('relay rejects self delivery, expiry, missing receiver and disconnect', () => {
  const { s, use, b, online } = pair()
  b.zone = 2
  use(0, 'spark')
  use(0, 'bud')
  use(0, 'pass')
  assert.equal(s.tide.passed, false)
  use(1, 'receive')
  use(0, 'pass')
  assert.equal(s.tide.relay, 1)
  s.time = s.tide.expires
  use(1, 'bud')
  assert.deepEqual(s.tide.done, [])
  mechanisms(s, online, 0)
  use(0, 'spark')
  mechanisms(s, [true, false], 30)
  assert.equal(s.tide.relay, -1)
  assert.equal(floor(2, false, 240, 176), false)
  assert.equal(floor(2, false, 240, 226), true)
})
test('wrong notes reset, reader is mandatory, treasure and upgrades pay once', () => {
  const { s, use, online } = pair()
  s.tide.score = [1, 2, 0, 2]
  use(0, 'note1')
  assert.equal(s.tide.notes, 0)
  use(1, 'reader')
  use(0, 'note1')
  assert.equal(s.tide.notes, 1)
  use(0, 'note0')
  assert.equal(s.tide.notes, 0)
  for (const n of s.tide.score) use(0, 'note' + n)
  assert.ok(s.tide.done.includes('q7'))
  use(0, 'heartwood')
  use(1, 'heartwood')
  assert.equal(s.tide.claimed, false)
  s.tide.done.push('q6')
  use(0, 'heartwood')
  use(1, 'heartwood')
  assert.equal(s.coins, 180)
  assert.equal(s.store.shrimp, 2)
  use(1, 'pack')
  const sand = s.tide.sand
  for (const i of [0, 1]) action(s, i, online, { kind: 'net' })
  assert.equal(s.tide.sand, sand - 2)
  use(0, 'shrimp')
  use(1, 'shrimp')
  assert.equal(s.people[0].bag.shrimp + s.people[1].bag.shrimp, 2)
  use(0, 'moth')
  use(1, 'moth')
  assert.equal(s.store.pearl, 2)
})

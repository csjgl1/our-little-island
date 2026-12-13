import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newIsland, player, action, tick } from '../server/game.ts'
import { spot, route, walkable, dist } from '../shared/world.ts'
test('diagonal approach to dock is walkable along its entire path', () => {
  const end = spot('fish')!
  for (const offset of [0, 0.1, 0.5, 1, 1.9, 2, 2.2, 3, 3.95]) {
    let p = { x: 316 + offset, y: 119 + offset }
    const path = route(p, end)
    for (const q of path) {
      for (let j = 1; j <= 16; j++)
        assert.ok(
          walkable(p.x + ((q.x - p.x) * j) / 16, p.y + ((q.y - p.y) * j) / 16),
        )
      p = q
    }
    assert.ok(dist(p, end) < 4)
  }
})
test('farm, processing, cooking failure, expiry, upgrades, decor and economy', () => {
  const s = newIsland('ABCDEF'),
    p = player('测试', 0)
  s.people.push(p)
  const run = (kind: string, n?: number, m?: number, value?: number) =>
    action(s, 0, [true, false], { kind, n, m, value, id: 'plot3' })
  Object.assign(p, spot('plot3'))
  run('use')
  assert.equal(s.beds[3], -1)
  run('use')
  tick(s, 22001)
  run('use')
  assert.ok(p.bag.tomato >= 4)
  run('sauce')
  assert.equal(p.bag.sauce, 1)
  Object.assign(p, spot('kitchen'))
  run('start')
  const bag = { ...p.bag }
  run('hit')
  assert.equal(p.pose, '焦了')
  assert.deepEqual(p.bag, bag)
  tick(s, 90000)
  run('hit')
  assert.equal(p.cook, null)
  assert.equal(s.coins, 80)
  run('upgrade', 1)
  assert.equal(s.level, 1)
  s.store.wood = 20
  run('upgrade', 1)
  assert.equal(s.level, 2)
  assert.equal(s.coins, 0)
  run('upgrade', 1)
  assert.equal(s.level, 2)
  tick(s, 90000)
  assert.equal(s.order.dish, 2)
  Object.assign(p, spot('home'))
  run('buy', 1, 1)
  assert.equal(s.decor[1], -1)
  s.coins = 150
  run('expand', 1)
  run('expand', 1)
  assert.equal(s.size, 2)
  assert.equal(s.coins, 50)
  run('move', 9, 0, 0)
  assert.equal(s.decor[0], -1)
  assert.equal(s.decor[9], 0)
  run('move', 10, 0, 0)
  assert.equal(s.decor[10], -1)
  run('buy', 0, 4)
  run('buy', 0, 3)
  assert.equal(s.coins, 32)
  assert.equal(s.decor[0], 4)
  run('buy', -1, 1)
  run('buy', 0.5, 1)
  run('buy', 4, Infinity)
  assert.equal(s.coins, 32)
})

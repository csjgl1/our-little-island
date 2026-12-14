import type { Look } from '../shared/world'
export let g: CanvasRenderingContext2D
export function use(ctx: CanvasRenderingContext2D) {
  g = ctx
  g.imageSmoothingEnabled = false
}
export function sheet(w: number, h: number, draw: () => void) {
  const old = g,
    c = document.createElement('canvas')
  c.width = w
  c.height = h
  use(c.getContext('2d')!)
  draw()
  useIf(old)
  return c
}
function useIf(old: CanvasRenderingContext2D) {
  g = old
}
export function rect(x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
export function oval(x: number, y: number, r: number, h: number, c: string) {
  for (let i = -h; i <= h; i++) {
    const w = Math.round(r * Math.sqrt(1 - (i * i) / (h + 0.45) ** 2))
    rect(x - w, y + i, 2 * w + 1, 1, c)
  }
}
export function line(
  x: number,
  y: number,
  X: number,
  Y: number,
  c: string,
  w = 1,
) {
  const d = Math.ceil(Math.max(Math.abs(x - X), Math.abs(y - Y))) || 1
  for (let i = 0; i <= d; i++)
    rect(x + ((X - x) * i) / d, y + ((Y - y) * i) / d, w, w, c)
}
export function place(
  x: number,
  y: number,
  scale: number,
  f: () => void,
  flip = false,
) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(flip ? -scale : scale, scale)
  f()
  g.restore()
}
export function rand(seed: number) {
  let n = seed | 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function sprite(
  x: number,
  y: number,
  rows: string[],
  pal: Record<string, string>,
) {
  rows.forEach((row, i) =>
    [...row].forEach((k, j) => {
      if (pal[k]) rect(x + j, y + i, 1, 1, pal[k])
    }),
  )
}
export const ink = '#563b42',
  wood = '#915044',
  cream = '#fff7d6',
  gold = '#ffb53d'
export function box(
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  b = ink,
) {
  rect(x + 1, y - 1, w - 2, h + 2, b)
  rect(x - 1, y, w + 2, h, b)
  rect(x, y, w, h, c)
}
export function heart(x: number, y: number) {
  sprite(
    x - 4,
    y - 4,
    [
      '.oo..oo.',
      'oppooppo',
      'owpppppo',
      'oppppppo',
      '.oppppo.',
      '..oppo..',
      '...oo...',
    ],
    { p: '#ff6073', o: '#ad4353', w: cream },
  )
}
export function flower(x: number, y: number, c = cream) {
  rect(x, y, 1, 5, '#39875b')
  rect(x - 2, y + 2, 2, 1, '#4ca246')
  rect(x + 1, y + 1, 2, 1, '#45924e')
  rect(x - 2, y - 1, 5, 2, c)
  rect(x - 1, y - 2, 3, 4, c)
  rect(x, y - 1, 1, 2, '#f79c27')
}
export const leaves = [
  '#175f53',
  '#24835a',
  '#42a858',
  '#78c74f',
  '#addb55',
  '#e1ed78',
]
export function bush(x: number, y: number, r: number, seed = 64, pal = leaves) {
  const rng = rand(seed)
  oval(x, y, r, Math.ceil(r * 0.73), pal[0])
  for (let i = 0; i < 42; i++) {
    const a = rng() * 6.28,
      d = rng() ** 0.55 * r * 0.92,
      X = x + Math.cos(a) * d,
      Y = y + Math.sin(a) * d * 0.68
    const j = Math.min(
      4,
      Math.max(1, Math.floor(2.6 + ((y - Y) / r) * 3.3 + rng() * 0.95)),
    )
    const w = 1 + Math.floor(rng() * r * 0.22)
    oval(X, Y, w + 1, w, pal[j])
    rect(X - w, Y - w, w + 1, 1, pal[j + 1])
    if (i % 2 === 0) rect(X + 1, Y - w - 1, 2, 2, pal[j + 1])
  }
}
export function tree(x: number, y: number, seed = 3, fruit = true) {
  const rng = rand(seed + 99)
  oval(x, y, 19, 5, '#33755555')
  box(x - 4, y - 24, 8, 23, '#94503b')
  rect(x - 3, y - 16, 3, 15, '#d17c46')
  for (const d of [-1, 1]) {
    line(x, y - 9, x + d * 7, y - 17, wood, 3)
    line(x + 2 * d, y - 4, x + 7 * d, y - 1, wood, 2)
  }
  bush(x - 9, y - 22, 12, seed + 55)
  bush(x + 8, y - 24, 13, seed + 2)
  bush(x - 3, y - 35, 14, seed)
  bush(x, y - 26, 10, seed + 8)
  if (fruit)
    for (let i = 0; i < 5; i++) {
      const X = x + i * 7 - 14,
        Y = y - 18 - rng() * 15
      oval(X, Y, 2, 2, '#bb4b32')
      oval(X, Y - 1, 2, 2, '#ff773d')
      rect(X - 1, Y - 2, 2, 1, '#ffda65')
      rect(X, Y - 4, 2, 1, '#255e3e')
    }
}
const outfits = [
  '#ff6156',
  '#3387bc',
  '#70ba8a',
  '#bd7ed1',
  '#ec9e34',
  '#e85d98',
]
const skins = ['#ffdab1', '#efb387', '#b57551']
export function person(
  look: Look,
  t: number,
  moving = false,
  face = 0,
  pose = '',
) {
  const { skin, hair, dress } = look
  const color = outfits[dress],
    f = skins[skin],
    h = ['#8a4834', '#493548', '#dc8240', '#674457'][hair],
    light = ['#bd6940', '#674750', '#ffb74b', '#945c6a'][hair]
  const dance = pose === '跳舞' || pose === '夹到啦',
    wave = pose === '欢呼' || pose === '击掌' || pose === '合影'
  if (!moving && !pose && t % 26500 > 24500) pose = '哈欠'
  const step = Math.sin(t / (dance ? 48 : 75))
  const stride = moving || dance ? Math.round(step * 2) : 0
  oval(0, -1, 9, 2, '#35243645')
  for (const d of [-1, 1]) {
    box(d * 3 - 2, -5 - Math.max(0, stride * d), 4, 4, '#663f42')
    rect(d * 3 - 2, -3 - Math.max(0, stride * d), 3, 1, '#dd905e')
  }
  place(
    dance ? step * 2 : 0,
    moving || dance
      ? -Math.abs(stride)
      : wave
        ? -Math.abs(Math.sin(t / 140)) * 4
        : Math.round(Math.sin(t / 490) * 0.52),
    1,
    () => {
      if (hair === 0 || hair === 3) {
        oval(0, -15, 11, 7, ink)
        oval(0, -16, 10, 7, h)
      }
      box(-5, -12, 11, 8, color)
      rect(-5, -6, 11, 1, cream)
      rect(-4, -4, 9, 2, '#40496a')
      for (const d of [-1, 1]) {
        const X = d * 7 - 1,
          Y =
            wave || dance
              ? -14 + (dance ? stride * d : 0)
              : pose === '牵手' || pose === '拥抱'
                ? -10
                : -8 + stride * d
        box(X, Y, 3, 3, f)
        rect(X, Y + (wave || dance ? 2 : -1), 3, 2, color)
      }
      if (face !== 2) {
        rect(-3, -11, 7, 2, cream)
        rect(-1, -10, 3, 2, cream)
        rect(0, -7, 1, 1, gold)
      }
      oval(0, -20, 11, 10, ink)
      oval(0, -20, 10, 9, h)
      if (face !== 2) {
        oval(0, -17, 10, 7, ink)
        oval(0, -17, 9, 6, f)
        oval(-9, -16, 1, 2, f)
        oval(9, -16, 1, 2, f)
        if (pose === '焦了') oval(0, -17, 9, 5, '#79605b')
        const blink =
          t % 4100 < 130 ||
          wave ||
          dance ||
          pose === '拥抱' ||
          pose === '喷嚏' ||
          pose === '哈欠'
        for (const d of [-1, 1]) {
          const X = 4 * d + face * 2
          if (blink) {
            rect(X - 1, -17, 3, 1, ink)
            rect(X, -18, 1, 1, ink)
          } else {
            rect(X - 1, -18, 2, 4, '#38283a')
            rect(X, -18, 1, 1, cream)
          }
          rect(6 * d - 1 + face, -14, 3, 1, '#f38578')
        }
        rect(
          face * 2 - 1,
          -14,
          2,
          pose === '夹到啦' || pose === '喷嚏' || pose === '哈欠' ? 3 : 1,
          ink,
        )
        for (const [x, y, r] of [
          [-7, -22, 3],
          [-4, -23, 3],
          [0, -24, 4],
          [5, -23, 4],
          [8, -21, 2],
        ]) {
          oval(x + face, y, r, 3, h)
          rect(x + face - 1, y - 1, 2, 1, light)
        }
      }
      if (hair === 0 || hair === 2) {
        oval(0, -25, 14, 3, ink)
        oval(0, -26, 14, 3, '#eda648')
        oval(0, -27, 13, 2, '#ffe48b')
        oval(0, -29, 9, 6, ink)
        oval(0, -29, 8, 5, '#ffcf62')
        rect(-7, -31, 14, 1, '#ffeb93')
        rect(-8, -28, 17, 2, color)
        rect(-6, -33, 5, 1, '#fff2a4')
        flower(7, -28)
      } else if (hair === 1) {
        oval(0, -25, 10, 6, ink)
        oval(0, -25, 9, 5, color)
        rect(-6, -28, 6, 1, '#86d8e8')
        box(-9, -25, 20, 2, '#5ab4da')
        rect(-1, -29, 3, 3, cream)
        rect(0, -28, 1, 1, color)
      } else {
        for (const d of [-1, 1]) {
          oval(d * 8, -27, 5, 5, ink)
          oval(d * 8, -27, 4, 4, h)
          rect(d * 8 - 2, -30, 4, 1, light)
        }
        flower(7, -25, '#ffd2dc')
      }
      if (pose === '焦了')
        for (let i = 0; i < 3; i++)
          oval(i * 4 - 4, -35 - ((t / 100 + i * 4) % 11), 2, 2, '#63455ad0')
      if (pose === '哈欠') {
        for (let j = 0; j < 2; j++) {
          const y = -35 - j * 7 - Math.sin(t / 440) * 2
          rect(12 + j * 4, y, 4, 1, ink)
          line(15 + j * 4, y, 12 + j * 4, y + 3, ink)
          rect(12 + j * 4, y + 3, 4, 1, ink)
        }
      }
      if (pose === '浇水') {
        box(7, -10, 8, 6, '#74c8e9')
        line(14, -7, 19, -9, '#537baf', 2)
        for (let i = 0; i < 4; i++)
          rect(18 + i, -7 + ((i * 3 + t / 42) % 10), 1, 2, '#b3f6ff')
      }
      if (pose === '喷嚏')
        for (let j = 0; j < 3; j++)
          rect(12 + ((t / 62) % 8), -10 - j * 4, 2, 2, cream)
      if (pose === '巨型番茄') icon('tomato', 0, -48, 2)
    },
    face === -1,
  )
}
export function animal(id: string, t: number) {
  const cat = id === 'cat',
    duck = id === 'duck',
    crab = id === 'crab'
  const c = cat ? '#ff9937' : duck ? '#ffe061' : crab ? '#f8634c' : '#364568'
  oval(0, 0, 11, 2, '#25395444')
  if (crab) {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) line(5 * d, -4, d * (10 + i), -i * 2, wood, 2)
      oval(11 * d, -9 + Math.sin(t / 230), 3, 3, wood)
      oval(11 * d, -10 + Math.sin(t / 230), 3, 2, c)
    }
    oval(0, -6, 8, 5, wood)
    oval(0, -7, 8, 4, c)
    for (const d of [-1, 1]) {
      oval(4 * d, -11, 2, 2, cream)
      rect(4 * d, -12, 1, 3, ink)
    }
    return
  }
  if (cat) {
    line(-5, -4, -13, -6, wood, 3)
    line(-13, -6, -14, -10 + Math.sin(t / 280) * 3, c, 3)
  }
  const y = Math.round(Math.sin(t / 380) * 0.7)
  oval(0, -8 + y, 9, 8, ink)
  oval(0, -8 + y, 8, 7, c)
  oval(0, -6 + y, 6, 5, cream)
  for (const d of [-1, 1]) {
    oval(d * 5, -1, 2, 1, cat ? cream : gold)
    if (cat) {
      box(d * 7 - 2, -20 + y, 4, 7, c)
      rect(d * 7 - 1, -19 + y, 2, 3, '#f47068')
    }
  }
  oval(0, -12 + y, 10, 7, ink)
  oval(0, -12 + y, 9, 6, c)
  oval(0, -10 + y, 8, 4, cream)
  for (const d of [-1, 1]) {
    rect(d * 4, -13 + y, 1, 3, ink)
    rect(d * 6 - 1, -10 + y, 2, 1, '#ff9c8e')
  }
  if (cat) {
    rect(-1, -11 + y, 2, 1, wood)
    rect(-2, -9 + y, 1, 1, wood)
    rect(1, -9 + y, 1, 1, wood)
    for (let i = -1; i < 2; i++) rect(i * 3 - 1, -18 + y, 2, 3, '#d2652d')
  } else oval(0, -10 + y, duck ? 4 : 2, 1, '#ff8a29')
  if (duck) {
    oval(0, -17 + y, 9, 6, wood)
    oval(0, -17 + y, 8, 5, gold)
    box(-11, -18 + y, 21, 2, '#ffdc45', wood)
    rect(-2, -22 + y, 3, 5, '#fff490')
  }
  if (!duck && !cat) box(-7, -6 + y, 14, 2, '#f15b4e')
}
export function icon(id: string, x: number, y: number, k = 1) {
  place(x, y, k, () => {
    const red = '#f85441',
      green = '#56af49',
      blue = '#56bde4'
    if (id === 'coin') {
      oval(0, 0, 6, 6, '#a45727')
      oval(0, 0, 5, 5, '#ffcf38')
      oval(0, 0, 3, 3, '#e99225')
      rect(-1, -3, 2, 6, '#fff589')
      rect(-3, -4, 2, 1, cream)
    } else if (id === 'tomato') {
      oval(0, 1, 7, 6, wood)
      oval(0, 1, 6, 5, red)
      rect(-4, -2, 3, 2, '#ffaf66')
      rect(-4, -5, 9, 2, green)
      rect(-1, -7, 2, 5, '#338251')
    } else if (id === 'fish') {
      for (let i = -4; i <= 4; i++)
        rect(4 + Math.abs(i), i, 5 - Math.abs(i), 1, '#3388bb')
      oval(-1, 0, 7, 5, '#385480')
      oval(-1, 0, 6, 4, blue)
      oval(-1, 2, 5, 2, cream)
      rect(-5, -1, 2, 2, ink)
      rect(0, -2, 3, 1, cream)
    } else if (id === 'wood') {
      box(-5, -4, 11, 9, '#b56937')
      oval(-5, 0, 3, 5, wood)
      oval(-5, 0, 2, 4, '#ffce79')
      rect(-1, -2, 7, 1, gold)
    } else if (id === 'pearl') {
      oval(0, 0, 6, 6, '#9763b7')
      oval(0, 0, 5, 5, '#e1c9ff')
      oval(-2, -2, 2, 2, '#fff')
    } else if (id === 'sock') {
      box(-3, -6, 6, 11, blue)
      box(-6, 2, 7, 4, blue)
      rect(-3, -5, 6, 2, cream)
    } else if (id === 'sauce') {
      box(-5, -4, 10, 10, red)
      box(-4, -7, 8, 2, gold)
      rect(-5, -1, 10, 4, cream)
    } else if (id === 'bag') {
      box(-3, -7, 6, 4, gold)
      box(-6, -5, 12, 11, '#c57536')
      box(-5, -5, 10, 5, '#ffbb53')
      box(-4, 2, 8, 4, '#ef9746')
      rect(-1, -1, 2, 3, cream)
    } else if (id === 'seed') {
      oval(0, 5, 7, 2, wood)
      rect(-1, -2, 2, 7, '#2c7647')
      oval(-4, -3, 4, 2, '#3c8a47')
      oval(3, -5, 4, 3, green)
      rect(2, -7, 4, 1, '#c1e764')
    } else if (id === 'key') {
      oval(3, -3, 5, 5, wood)
      oval(3, -3, 4, 4, gold)
      oval(3, -3, 2, 2, wood)
      line(0, 0, -6, 6, wood, 3)
      line(0, 0, -6, 6, gold, 2)
      rect(-4, 5, 3, 2, gold)
    } else if (id === 'sun') {
      for (let i = 0; i < 8; i++)
        rect(
          7 * Math.cos(i * 0.785) - 1,
          7 * Math.sin(i * 0.785) - 1,
          2,
          2,
          '#f38534',
        )
      oval(0, 0, 5, 5, '#ff9225')
      oval(0, 0, 4, 4, '#ffcf3f')
    } else if (id === 'moon') {
      oval(0, 0, 6, 6, '#464675')
      oval(-2, 0, 4, 5, '#ffe480')
      oval(0, -2, 3, 4, '#464675')
    } else if (id === 'heart') heart(0, 0)
    else if (id === 'music' || id === 'mute') {
      rect(-3, -5, 10, 3, ink)
      rect(-3, -5, 2, 10, ink)
      rect(5, -5, 2, 9, ink)
      oval(-5, 5, 2, 2, ink)
      oval(3, 4, 2, 2, ink)
      if (id === 'mute') line(-7, -7, 6, 6, red, 2)
    } else if (id === 'screen') {
      for (const d of [-1, 1])
        for (const e of [-1, 1]) {
          rect(d * 6 - (d > 0 ? 4 : 0), e * 5, 5, 2, ink)
          rect(d * 6 - (d > 0 ? 1 : 0), e * 5 - (e > 0 ? 3 : 0), 2, 5, ink)
        }
    } else if (id === 'book') {
      box(-6, -6, 12, 13, '#70bba4')
      rect(-4, -6, 1, 13, cream)
      rect(0, -3, 4, 2, cream)
      rect(-3, 5, 9, 2, cream)
    } else if (id.startsWith('dish')) {
      oval(0, 3, 10, 5, '#457392')
      oval(0, 2, 10, 5, cream)
      if (id === 'dish0') {
        oval(0, 0, 8, 5, wood)
        oval(0, -1, 8, 4, red)
        oval(-2, -1, 4, 2, '#ffac58')
        rect(-3, -2, 5, 1, cream)
      } else {
        oval(0, 0, 8, 4, wood)
        oval(0, -1, 7, 3, id === 'dish1' ? '#ed9f4b' : red)
        for (let i = -4; i <= 4; i += 4) line(i + 1, -3, i - 1, 1, wood)
      }
      rect(2, -4, 3, 2, green)
      rect(4, -5, 3, 2, '#89cd44')
    }
  })
}

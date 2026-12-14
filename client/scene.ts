import {
  g,
  rect,
  oval,
  box,
  line,
  place,
  rand,
  sheet,
  bush,
  tree,
  flower,
  wood,
  ink,
  cream,
  gold,
  person,
  animal,
  heart,
} from './art'
export function building(x: number, y: number, cafe = false) {
  place(x, y, 1, () => {
    const dark = cafe ? '#953f3a' : '#2e5660',
      mid = cafe ? '#df5340' : '#20858b',
      light = cafe ? '#ff8352' : '#52bbae'
    oval(0, 0, 43, 6, '#21563844')
    box(-33, -35, 66, 34, '#e59955')
    rect(-32, -30, 64, 25, '#ffe8af')
    for (let i = -31; i < 34; i += 7) rect(i, -28, 1, 22, '#f7cd8b')
    box(16, -61, 9, 23, '#c06044')
    box(14, -63, 13, 4, '#f79960')
    for (let j = 0; j < 6; j++) {
      const w = 26 + j * 3
      box(-w, -55 + j * 5, w * 2, 6, dark)
      for (let i = -w; i < w - 2; i += 6) {
        rect(i, -55 + j * 5, 5, 5, mid)
        rect(i, -55 + j * 5, 5, 2, light)
        rect(i + 1, -50 + j * 5, 3, 1, mid)
      }
    }
    box(-28, -57, 56, 4, mid)
    rect(-27, -57, 54, 1, light)
    for (const d of [-1, 1]) {
      const X = d * 22
      box(X - 7, -20, 14, 13, wood)
      rect(X - 5, -18, 10, 9, '#589ca4')
      rect(X - 4, -16, 8, 7, '#94dfd9')
      rect(X - 5, -14, 10, 1, cream)
      rect(X - 1, -18, 2, 10, cream)
      box(X - 8, -7, 16, 4, '#a65c39')
      for (let i = -6; i <= 6; i += 3)
        flower(X + i, -9 + (i % 2), i % 2 ? '#ff705c' : '#ffcc43')
    }
    box(-10, -23, 20, 22, wood)
    box(-7, -19, 14, 18, '#ae6038')
    for (let j = -6; j < 7; j += 4) rect(j, -18, 2, 17, '#ca7e43')
    box(-5, -17, 10, 7, '#7ec9c2')
    rect(3, -7, 2, 2, gold)
    box(-12, -2, 24, 4, '#edb578')
    rect(-11, -2, 22, 1, cream)
    if (cafe) {
      for (let j = 0; j < 11; j++) {
        const X = j * 7 - 38,
          col = j % 2 ? '#fff4ce' : '#fa6851'
        rect(X, -29, 7, 7, col)
        oval(X + 3, -22, 3, 3, j % 2 ? '#efcb9a' : dark)
        oval(X + 3, -23, 3, 2, col)
      }
      box(-17, -48, 34, 15, cream)
      box(-15, -47, 30, 13, '#754343', wood)
      oval(-1, -41, 7, 4, '#ffd984')
      for (let i = -4; i <= 4; i++)
        rect(6 + Math.abs(i), -41 + i, 5 - Math.abs(i), 1, '#ffd984')
      rect(-5, -42, 2, 2, ink)
      rect(-1, -44, 1, 6, wood)
    } else {
      for (let j = 0; j < 18; j++) {
        rect(-j, -51 + j, j * 2 + 1, 1, cream)
        rect(-j - 2, -52 + j, 4, 3, wood)
        rect(j - 1, -52 + j, 4, 3, wood)
      }
      oval(0, -39, 6, 6, wood)
      oval(0, -39, 4, 4, '#74c5c7')
      rect(0, -43, 1, 9, cream)
      rect(-4, -39, 9, 1, cream)
      heart(0, -25)
    }
  })
}
export function sea(w: number, h: number, top: number, t: number) {
  const grad = g.createLinearGradient(0, top, 0, h)
  grad.addColorStop(0, '#239bcf')
  grad.addColorStop(0.45, '#26c6d8')
  grad.addColorStop(1, '#5de4cf')
  g.fillStyle = grad
  g.fillRect(0, top, w, h - top)
  const rng = rand(60)
  for (let i = 0; i < w * 1.6; i++) {
    const y = top + rng() * (h - top),
      v = t * 0.001 + rng() * 8,
      x = rng() * w + Math.sin(v) * 5
    rect(x, y, rng() * 14 + 2, 1, i % 2 ? '#b3ffed4d' : '#147ab52b')
    if (i % 4 === 0) {
      rect(x, y, 4 + Math.sin(v) * 3, 1, '#c7fffa')
      rect(x - 2, y + 1, 2, 1, '#7df2ef')
    }
    if (i % 7 === 0 && Math.sin(v * 2) > 0.45) {
      rect(x - 2, y, 5, 1, '#fff')
      rect(x, y - 2, 1, 5, '#fff')
    }
  }
}
export function pier(x: number, y: number, w: number, h: number) {
  const rng = rand(176)
  rect(x + 3, y + 5, w, h, '#23607977')
  for (let j = 0; j < h; j += 8) {
    const X = x + Math.round(rng() * 2) - 1
    box(X, y + j, w, 7, '#cc804d', wood)
    rect(X, y + j, w, 5, '#f5af66')
    rect(X, y + j, w, 1, '#ffdc94')
    for (let i = 0; i < 5; i++)
      rect(
        X + rng() * (w - 9),
        y + j + 1 + rng() * 3,
        2 + rng() * 7,
        1,
        i % 2 ? '#db894f' : '#ffcb7f',
      )
    for (const dx of [2, w - 4]) rect(X + dx, y + j + 3, 2, 1, wood)
  }
  for (let j = 5; j < h; j += 24)
    for (const dx of [0, w]) {
      box(x + dx - 3, y + j - 5, 7, 12, wood)
      rect(x + dx - 2, y + j - 5, 3, 12, '#b46c43')
      oval(x + dx, y + j - 5, 4, 2, ink)
      oval(x + dx, y + j - 6, 4, 2, '#ffd18c')
      rect(x + dx - 2, y + j - 6, 4, 1, '#cd7e4c')
      rect(x + dx - 3, y + j - 2, 7, 2, cream)
    }
}
function cloud(x: number, y: number, s: number, seed: number) {
  place(x, y, s, () => {
    const rng = rand(seed),
      p = [
        [0, 0, 41, 6],
        [-21, -4, 14, 10],
        [4, -4, 21, 18],
        [23, -1, 11, 10],
        [-9, -5, 14, 12],
      ]
    for (let i = 0; i < 14; i++)
      p.push([rng() * 72 - 36, -rng() * 7, 3 + rng() * 8, 4 + rng() * 9])
    for (const [dy, c] of [
      [3, '#98dfed'],
      [0, '#d7f6f8'],
      [-4, '#fffdee'],
    ] as const)
      for (const [X, Y, w, h] of p)
        oval(Math.round(X), Math.round(Y) + dy, Math.floor(w), Math.floor(h), c)
    rect(-53, 4, 93, 3, '#c3f1f6')
    rect(-47, 7, 31, 1, '#e4faf7')
    rect(32, 1, 21, 2, '#fffdee')
  })
}
function lightHouse() {
  const rng = rand(2)
  for (let i = 0; i < 38; i++) {
    const x = rng() * 116 - 58,
      h = Math.floor(9 + 15 * (1 - Math.abs(x) / 55) + rng() * 6)
    box(x, -h, 9, h, '#84655b', '#495164')
    rect(x, -h, 6, h - 2, '#bd8468')
    rect(x, -h, 3, h - 4, '#e1ab79')
    rect(x, -h, 9, 5, '#84bb45')
  }
  for (let i = 0; i < 15; i++)
    bush(i * 7 - 47, -19 - Math.sin(i * 0.22) * 7, 9, i)
  for (let i = 0; i < 10; i++) {
    const x = i * 9 - 45,
      y = -28 - rng() * 10
    rect(x, y, 2, 11, wood)
    oval(x, y, 5, 11, '#147768')
    oval(x - 1, y - 2, 3, 9, '#369863')
  }
  place(12, -27, 0.55, () => building(0, 0, true))
  place(-14, -28, 1, () => {
    for (let i = 0; i < 50; i++) {
      const w = 7 + Math.floor(i / 10),
        red = (i > 11 && i < 22) || (i > 33 && i < 43)
      rect(-w - 1, -50 + i, 2 * w + 3, 1, ink)
      rect(-w, -50 + i, w * 2 + 1, 1, red ? '#e8503a' : '#fff6da')
      rect(w - 5, -50 + i, 6, 1, red ? '#ae4140' : '#c2cdcd')
      rect(-w + 2, -50 + i, 2, 1, red ? '#ff9b55' : '#fff')
    }
    for (const y of [-44, -23, -6]) box(-2, y, 4, 6, '#326477')
    box(-11, -52, 22, 4, '#d9523b')
    box(-7, -64, 14, 11, '#ffbe47')
    for (let i = -6; i <= 6; i += 4) rect(i, -64, 2, 11, ink)
    rect(-11, -57, 23, 2, ink)
    for (let i = -11; i < 12; i += 4) rect(i, -56, 1, 4, ink)
    for (let j = 0; j < 8; j++) {
      rect(-j - 2, -73 + j, j * 2 + 5, 2, ink)
      rect(-j - 1, -72 + j, j * 2 + 3, 1, '#f75a3c')
      rect(-j, -72 + j, j + 1, 1, '#ff9953')
    }
    rect(0, -80, 1, 8, ink)
    rect(1, -80, 7, 4, '#ff584a')
  })
  for (let i = 0; i < 15; i++) {
    const x = i * 6 - 44
    bush(x, -18 - rng() * 4, 6, 40 + i)
    flower(x, -23, i % 2 ? cream : gold)
  }
  for (let i = 0; i < 54; i++)
    rect(
      rng() * 142 - 68,
      rng() * 6,
      3 + rng() * 10,
      1,
      i % 3 ? '#deffff' : '#8decda',
    )
}
function sailboat() {
  box(-16, -2, 31, 3, '#cc7040')
  for (let i = 0; i < 5; i++)
    rect(-17 + i, 1 + i, 34 - i * 2, 1, i < 3 ? cream : '#df5240')
  rect(1, -33, 1, 32, wood)
  for (let i = 0; i < 27; i++) {
    const w = Math.round(i * 0.57)
    rect(1 - w, -30 + i, w, 1, i > 16 && i < 21 ? '#ff8562' : '#fff8d8')
    rect(3, -30 + i, w * 0.72, 1, '#ffe6ab')
  }
  rect(2, -33, 7, 3, '#f55048')
  rect(-20, 6, 41, 1, '#d4fffb')
}
let cover: HTMLCanvasElement, front: HTMLCanvasElement
export function titleScene(w: number, t: number) {
  if (!cover || cover.width !== w) {
    cover = sheet(w, 270, () => {
      const grad = g.createLinearGradient(0, 0, 0, 142)
      grad.addColorStop(0, '#42baf1')
      grad.addColorStop(0.65, '#86e0f8')
      grad.addColorStop(1, '#fff9ce')
      g.fillStyle = grad
      g.fillRect(0, 0, w, 142)
      const rng = rand(77)
      for (let i = 0; i < 34; i++)
        rect(rng() * w, 10 + rng() * 110, 8 + rng() * 32, 1, '#e0fbff4f')
      cloud(w * 0.13, 54, 1.05, 8)
      cloud(w * 0.78, 36, 0.55, 3)
      cloud(w * 0.95, 85, 1.65, 22)
      cloud(0, 115, 1.8, 2)
      cloud(w * 0.29, 118, 0.72, 13)
      cloud(w * 0.69, 112, 0.84, 6)
      for (let i = 0; i < w; i += 4) {
        const h = Math.round(
          9 + Math.sin(i * 0.064) * 4 + Math.cos(i * 0.11) * 3 + rng() * 3,
        )
        oval(i, 142, 13, h, '#75c6d6')
        oval(i, 145, 9, h - 2, '#4cb6be')
      }
      rect(0, 141, w, 129, '#c7f8eb')
    })
    front = sheet(w, 270, () => {
      const rng = rand(23),
        a = Math.min(1, w / 445)
      place(w * 0.145, 155, a, lightHouse)
      place(w * 0.805, 216, a * 1.42, () => pier(-29, 0, 58, 84))
      for (const side of [0, 1])
        place(
          side * w,
          0,
          a,
          () => {
            const y = 270 / a
            for (let i = 0; i < 19; i++)
              bush(i * 7 - 10, y - 10 + i * 1.35, 18, i * 134)
            for (let i = 0; i < 25; i++)
              bush(rng() * 53, y - rng() * 47, 14, i * 5)
            for (let i = 0; i < 35; i++) {
              const x = rng() * 102
              flower(
                x,
                y - 56 + rng() * 50 + x * 0.32,
                [cream, gold, '#ff8464', '#ffc3bc'][i % 4],
              )
            }
          },
          !!side,
        )
      for (let i = 0; i < 12; i++)
        bush(i * 9 - 14, Math.sin(i / 2) * 6 - 9 - i * 0.4, 17, 15 * i)
      for (let i = 0; i < 5; i++) bush(-4, i * 9, 16, i + 60)
    })
  }
  g.drawImage(cover, 0, 0)
  sea(w, 270, 142, t)
  const a = Math.min(1, w / 445)
  place(
    w * 0.817 + Math.sin(t / 3400) * 7,
    152 + Math.sin(t / 790) * 1.5,
    a,
    sailboat,
  )
  for (let i = 0; i < 5; i++) {
    const x =
        w * (i < 3 ? 0.71 + i * 0.043 : 0.22 + (i - 3) * 0.06) +
        Math.cos(t / 3200 + i) * 6,
      y = 65 + i * 6 + Math.sin(t / 1500 + i) * 5
    const d = 2 + Math.sin(t / 250 + i) * 2
    for (const sign of [-1, 1]) {
      line(x, y, x + sign * 4, y - d, '#386981')
      line(x + sign * 4, y - d, x + sign * 7, y - d + 1, '#386981')
    }
  }
  g.drawImage(front, 0, 0)
  place(w * 0.805, 216, a * 1.42, () => {
    personAt(-12, 8, 0)
    personAt(11, 9, 1)
    place(24, 21, 0.83, () => animal('cat', t))
    heart(0, -32 + Math.sin(t / 430) * 2)
    function personAt(x: number, y: number, i: number) {
      place(x, y, 1, () => person({ skin: i, hair: i, dress: i }, t + 500 * i))
    }
  })
}

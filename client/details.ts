import { itemIcon, panIngredients } from './paint'
import {
  sheet,
  g,
  rect,
  oval,
  wood,
  ink,
  cream,
  box,
  flower,
  line,
  icon,
  place,
  heart,
  use,
  animal,
  person,
} from './art'
export function logo(canvas: HTMLCanvasElement) {
  use(canvas.getContext('2d')!)
  const label = sheet(272, 82, () => {
    g.font =
      '800 43px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [i, c] of [...'我们的岛屿'].entries()) {
      g.fillStyle = '#fffdea'
      g.fillText(c, 44 + i * 46, 33 + Math.abs(i - 2) * 2)
    }
    const data = g.getImageData(0, 0, 272, 82)
    for (let i = 3; i < data.data.length; i += 4)
      data.data[i] = data.data[i] > 88 ? 255 : 0
    g.putImageData(data, 0, 0)
  })
  function stamp(c: string, r: number, dy: number) {
    const tinted = sheet(272, 82, () => {
      g.drawImage(label, 0, 0)
      g.globalCompositeOperation = 'source-in'
      rect(0, 0, 272, 82, c)
    })
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++)
        if (i * i + j * j <= r * r + 1) g.drawImage(tinted, i, dy + j)
  }
  stamp('#75402e', 4, 4)
  stamp('#75402e', 4, 0)
  stamp('#c77336', 2, 3)
  stamp('#ffcf72', 0, 1)
  g.drawImage(label, 0, 0)
  place(128, 10, 1, () => {
    line(6, 2, 7, 6, wood, 2)
    oval(2, -2, 6, 4, wood)
    oval(13, -4, 6, 4, wood)
    oval(2, -2, 5, 3, '#9bda39')
    oval(13, -4, 5, 3, '#52bd57')
    rect(-1, -4, 5, 1, '#e6ff91')
    rect(11, -6, 5, 1, '#b1f55e')
  })
  for (const x of [12, 260]) {
    rect(x - 4, 31, 9, 3, cream)
    rect(x - 1, 27, 3, 11, cream)
    rect(x - 1, 31, 3, 3, '#ffca4a')
  }
  const phrase = 'OUR LITTLE ISLAND'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '900 11px Verdana, sans-serif'
  for (const [i, c] of [...phrase].entries()) {
    const x = 136 + (i - 8) * 9
    g.lineWidth = 2.5
    g.lineJoin = 'round'
    g.strokeStyle = '#724531'
    g.strokeText(c, x, 73)
    g.fillStyle = cream
    g.fillText(c, x, 73)
  }
  heart(50, 72)
  heart(222, 72)
}
const images: Record<string, string> = {}
const lineIcons: Record<string, string> = {
  screen: 'M8 3H3V8 M16 3H21V8 M21 16V21H16 M3 16V21H8',
  bag: 'M9 6V4Q12 0 15 4V6 M5 20Q3 19 4 11Q4 5 12 5Q20 5 20 11Q21 19 19 20Z M8 20V14H16V20 M9 10H15',
  mute: 'M3 10H6L12 5V19L6 14H3Z M16 10L21 15 M16 15L21 10',
  music:
    'M9 17V6L20 3V15 M9 17A3 2.5 0 1 1 8.99 16.9 M20 15A3 2.5 0 1 1 19.99 14.9',
  heart: 'M12 21C-9 7 8 -1 12 8C16 -1 33 7 12 21Z',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20 M6 9L9 10 M6 13L9 14',
}
export function img(name: string) {
  if (lineIcons[name])
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      lineIcons[name] +
      '"/></svg>'
    )
  if (['shrimp', 'morel', 'dish3'].includes(name))
    images[name] ||= itemIcon(name === 'morel' ? 9 : 8)
  if (!images[name])
    images[name] = sheet(24, 24, () => {
      if (name.startsWith('decor')) decor(+name.slice(5))
      else icon(name, 12, 12)
    }).toDataURL()
  return '<img alt="" src="' + images[name] + '">'
}
function decor(n: number) {
  if (n === 0) {
    box(3, 5, 18, 16, wood)
    box(4, 4, 16, 12, cream)
    box(6, 5, 12, 4, '#ffdda8')
    box(4, 11, 16, 8, '#ee6953')
    rect(4, 11, 16, 2, cream)
    heart(12, 15)
  }
  if (n === 1) {
    box(5, 7, 14, 15, wood)
    box(4, 3, 16, 12, '#59ba82')
    box(3, 12, 18, 7, '#9ccc73')
    for (const x of [2, 18]) box(x, 10, 4, 9, '#55a462')
  }
  if (n === 2) {
    box(7, 13, 10, 8, '#c96d42')
    box(6, 12, 12, 3, '#ed975d')
    for (let j = 0; j < 3; j++)
      place(7 + j * 5, 7 + (j % 2) * 3, 1.5, () => flower(0, 0, '#ffbf2f'))
  }
  if (n === 3) {
    for (const x of [6, 16]) box(x, 12, 2, 9, wood)
    oval(12, 11, 10, 7, ink)
    oval(12, 9, 10, 7, '#ffa356')
    oval(12, 8, 9, 6, '#ffd78d')
    flower(12, 6, '#ff7351')
  }
  if (n === 4) {
    oval(12, 20, 6, 2, wood)
    box(11, 9, 2, 10, '#f4a651')
    oval(12, 9, 8, 7, '#ef8844')
    oval(12, 9, 7, 6, '#ffe779')
    rect(6, 9, 13, 3, cream)
  }
  if (n === 5) {
    box(3, 4, 18, 17, wood)
    for (const y of [5, 13]) {
      box(4, y, 16, 6, '#df7350')
      rect(11, y + 2, 3, 2, cream)
    }
  }
}
let ctx: AudioContext | undefined,
  beat = 0,
  active = false
function tone(
  midi: number,
  vol = 0.045,
  duration = 0.5,
  delay = 0,
  type: OscillatorType = 'sine',
) {
  if (!ctx || !active) return
  const start = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    gain = ctx.createGain()
  o.type = type
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  o.connect(gain).connect(ctx.destination)
  o.start(start)
  o.stop(start + duration)
}
export function sound(on: boolean) {
  try {
    ctx ??= new AudioContext()
    active = on
    if (on) {
      resumeSound()
      chime('!')
    } else void ctx.suspend().catch(() => {})
    return true
  } catch {
    active = false
    return false
  }
}
export function resumeSound() {
  if (active && ctx && ctx.state !== 'running')
    void ctx.resume().catch(() => {})
}
export function ring(note: number) {
  tone([72, 76, 81][note], 0.085, 1.6)
  tone([84, 88, 93][note], 0.03, 0.85, 0.015)
}
export function chime(msg = '') {
  if (msg.includes('灰') || msg.includes('袜')) {
    tone(56, 0.05, 0.22, 0, 'triangle')
    tone(46, 0.06, 0.37, 0.15, 'triangle')
  } else {
    tone(76, 0.05, 0.22)
    if (msg) {
      tone(81, 0.05, 0.4, 0.09)
      tone(85, 0.04, 0.5, 0.18)
    }
  }
}
setInterval(() => {
  if (!active || document.hidden) return
  const base = [60, 55, 57, 53][Math.floor(beat / 8)],
    notes = [
      76, 0, 79, 81, 0, 79, 74, 0, 71, 74, 0, 76, 0, 74, 0, 67, 69, 0, 72, 76,
      79, 0, 76, 0, 74, 72, 0, 69, 0, 67, 69, 72,
    ]
  if (beat % 4 === 0) tone(base - 12, 0.038, 1.7)
  tone(
    base + [0, 7, beat >= 16 && beat < 24 ? 3 : 4, 7][beat % 4],
    0.016,
    0.8,
    0.03,
    'triangle',
  )
  if (notes[beat]) tone(notes[beat], 0.025, 0.85)
  beat = (beat + 1) % 32
}, 320)

export function stove(
  canvas: HTMLCanvasElement,
  p: import('../shared/world').Player,
  t: number,
  dish: number,
) {
  const old = g
  use(canvas.getContext('2d')!)
  rect(0, 0, 154, 53, '#ffc581')
  for (let x = 0; x < 154; x += 14) {
    rect(x, 0, 1, 34, '#ffe0a4')
    rect(x, 34, 1, 19, '#c7794b')
  }
  for (let y = 0; y < 34; y += 11) rect(0, y, 154, 1, '#ffe0a4')
  box(0, 33, 154, 19, '#dc8657', wood)
  rect(0, 34, 154, 2, '#ffb863')
  place(29, 43, 1, () => person(p, t, false, 0, p.pose))
  place(127, 42, 1, () => animal('cat', t))
  box(55, 40, 43, 6, '#47516a')
  for (let i = 0; i < 8; i++)
    oval(59 + i * 5, 39, 2, Math.round(4 + Math.sin(t / 82 + i) * 2), '#ffd842')
  const hits = p.cook?.hits || 0
  const flip =
    p.cook && p.pose !== '焦了'
      ? Math.max(0, 1 - Math.abs(t - p.cook.last - 140) / 140)
      : 0
  place(76, 30, 1, () => {
    box(14, 1, 15, 3, wood)
    oval(0, 3, 19, 7, ink)
    oval(0, 0, 18, 7, '#736276')
    if (dish === 3) panIngredients(g, flip)
    else
      icon(
        dish === 0 ? 'tomato' : hits === 2 ? 'dish' + dish : 'fish',
        0,
        -3 - flip * 11,
      )
    if (dish === 2) icon('sauce', -11, -4)
    for (let j = 0; j < 3; j++) {
      const y = -8 - ((t / 95 + j * 4) % 12)
      line(j * 6 - 5, y, j * 6 - 3, y - 4, cream)
    }
  })
  use(old)
}

import { io } from 'socket.io-client'
import {
  type Island,
  type Point,
  items,
  goods,
  recipes,
  guests,
  price,
  poses,
  furniture,
  clock,
  meter,
  nearest,
  spots,
  dist,
} from '../shared/world'
import { use, place, person, sheet } from './art'
import { titleScene } from './scene'
import { mapScene } from './map'
import { img, logo, sound, resumeSound, chime, stove } from './details'
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const scene = $<HTMLCanvasElement>('scene'),
  ctx = scene.getContext('2d', { alpha: false })!
const main = document.querySelector('main')!,
  heading = document.querySelector('h2')!
const socket = io({
  autoConnect: false,
  timeout: 8000,
  reconnectionDelayMax: 4000,
})
let guarded = false
// Safari can deny storage even if the page itself loads.
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
let s: Island | undefined,
  i = 0,
  online: boolean[] = [],
  stamp = 0,
  view = '',
  noticeTimer = 0,
  muted = true
let origin = { ox: 0, oy: 0 },
  players: Point[] = [],
  moving: boolean[] = [],
  last = 0,
  selected = -1,
  from = -1
let session = {
  code: read('island') || '',
  token: '',
  name: '',
  create: false,
}
function info(msg: string) {
  $('notice').textContent = msg
  $('notice').style.opacity = '1'
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => ($('notice').style.opacity = '0'), 2300)
}
function button(key: string, text: string, classes = '', disabled = false) {
  return (
    '<button data-do="' +
    key +
    '" class="' +
    classes +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    text +
    '</button>'
  )
}
function update(el: HTMLElement, html: string) {
  if (el.dataset.state !== html) {
    el.innerHTML = html
    el.dataset.state = html
  }
}
function show(id: string, title: string, html: string) {
  if (view !== id) {
    stop()
    main.scrollTop = 0
    selected = from = -1
  }
  document.body.dataset.view = id
  view = id
  heading.textContent = title
  main.innerHTML = html
  $('overlay').hidden = false
}
function close() {
  document.body.dataset.view = ''
  view = ''
  $('overlay').hidden = true
  main.innerHTML = ''
}
$('close').onclick = close
$('overlay').onclick = (e) => {
  if (e.target === $('overlay')) close()
}
$('screen').innerHTML = img('screen')
$('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    info('此浏览器请使用“添加到主屏幕”全屏游玩')
  }
}
$('sound').innerHTML = img('mute')
$('sound').onclick = () => {
  muted = !muted
  if (!sound(!muted)) {
    muted = true
    info('声音暂不可用，请检查静音开关后再点音乐')
  }
  $('sound').innerHTML = img(muted ? 'mute' : 'music')
}
for (const [key, pic] of [
  ['bag', 'bag'],
  ['social', 'heart'],
  ['guide', 'book'],
]) {
  $(key).innerHTML = img(pic)
  $(key).onclick = () => panel(key)
}
$('info').onclick = () => panel('guide')
$('room').onclick = () => panel('room')
function welcome() {
  s = undefined
  players = []
  close()
  $('hud').hidden = true
  $('welcome').hidden = false
  session.code = read('island') || ''
  $('choices').innerHTML =
    (session.code ? button('resume', img('bag') + '继续回岛', 'primary') : '') +
    button('create', img('seed') + '创建小岛', session.code ? '' : 'primary') +
    button('join', img('key') + '加入小岛')
  resize()
}
function joinSession() {
  socket.emit('enter', {
    ...session,
    copy: session.code ? read('save:' + session.code) : undefined,
  })
}
socket.on('recovery', (code: string, copy: string) => {
  try {
    localStorage.setItem('save:' + code, copy)
  } catch {
    info('无法保存本机副本，请下载全岛备份')
  }
})
function enter(create: boolean, code = '', name = '', token = '') {
  session = {
    create,
    code,
    name,
    token: token || read('key:' + code) || '',
  }
  close()
  info('正在靠岸…')
  if (socket.connected) joinSession()
  else socket.connect()
}
socket.on('connect', () => joinSession())
socket.on('connect_error', async () => {
  info('连接失败，正在重试…')
  try {
    if ((await fetch('/session', { cache: 'no-store' })).status === 401)
      location.reload()
  } catch {
    /* Socket.IO retries after connectivity returns. */
  }
})
socket.on('disconnect', (reason) => {
  if (reason !== 'io client disconnect' && s) info('海风有点大，正在重连…')
})
socket.on('rejected', (msg) => {
  socket.disconnect()
  welcome()
  info(msg)
})
socket.on('joined', (a) => {
  i = a.i
  session = { ...a, name: session.name, create: false }
  guarded = !!a.guarded
  try {
    localStorage.setItem('key:' + a.code, a.token)
    localStorage.setItem('island', a.code)
  } catch {
    setTimeout(() => info('无法保存到浏览器，请记下房间码和回岛密钥'), 2500)
  }
  $('welcome').hidden = true
  $('hud').hidden = false
  close()
  info((s ? '已重新靠岸' : '欢迎回岛') + ' · 房间码 ' + a.code)
})
let sig = '',
  lastBite = 0
socket.on('world', (world: Island, active: boolean[]) => {
  const first = !s
  s = world
  online = active
  stamp = performance.now()
  if (first) {
    $('hint').hidden = false
    resize()
    players = s.people.map((p) => ({ x: p.x, y: p.y }))
    sig = ''
  }
  if (players.length < s.people.length) players.push({ ...s.people[1] })
  const p = s.people[i],
    next = JSON.stringify([
      p.bag,
      p.cook,
      p.dress,
      p.skin,
      p.hair,
      s.coins,
      s.store,
      s.level,
      s.decor,
      s.floor,
      s.size,
      s.order,
      s.review,
      online,
    ])
  if (next !== sig) {
    sig = next
    if (
      ['home', 'kitchen', 'bag', 'store', 'shop', 'social', 'look'].includes(
        view,
      )
    )
      panel(view)
  }
})
socket.on('notice', (msg) => {
  info(msg)
  chime(msg)
})
socket.on('arrived', (id) => {
  if (!view) interact(id)
})
function act(
  kind: string,
  n?: number,
  m?: number,
  value?: number,
  id?: string,
) {
  if (!socket.connected) return info('还在重连，请稍候')
  socket.emit('act', { kind, n, m, value, id })
}
function interact(id?: string) {
  if (!s || view) return
  id ??= nearest(s.people[i])?.id
  if (!id) return panel('guide')
  if (['home', 'store', 'shop', 'kitchen'].includes(id)) panel(id)
  else act('use', undefined, undefined, undefined, id)
}
$('use').onclick = () => interact()
function panel(id: string) {
  if (!s) return
  const p = s.people[i],
    b = p.bag,
    d = s.order.dish,
    r = recipes[d],
    money = img('coin') + ' ' + s.coins
  const resources =
    '<p>' +
    money +
    '　' +
    img('wood') +
    ' ' +
    (b.wood + s.store.wood) +
    ' <small>含公仓木材</small></p>'
  if (id === 'room') {
    show(
      id,
      '我们的小岛',
      '<p>把房间码告诉另一半，在另一台设备选择「加入小岛」。</p><div class="roomcode">' +
        s.code +
        '</div><div id="names" class="soft"></div><p>个人回岛密钥仅供自己换设备使用，请私下保存。</p><input id="secret" type="password" readonly>' +
        button('secret', '显示 / 隐藏密钥', 'wide') +
        button('exit', '保存并回到标题', 'wide') +
        (guarded
          ? '<a class="wide" href="/backup" download>下载全岛备份</a><form method="post" action="/logout"><button class="wide">退出本机登录</button></form>'
          : ''),
    )
    $('names').textContent = s.people
      .map(
        (x, j) =>
          x.name +
          (j === i ? '（我）' : '') +
          (online[j] ? ' 在线' : ' 休息中'),
      )
      .join('　')
    $<HTMLInputElement>('secret').value = session.token
  }
  if (id === 'guide')
    show(
      id,
      '岛民手册',
      '<p class="soft">' +
        img('dish' + d) +
        ' 今日订单 · ' +
        r.name +
        '　' +
        money +
        '</p><p>点地图自动走近并互动，也可以用摇杆、WASD 或方向键移动，按 E 或空格互动。Esc 关闭。</p><p>左下菜地连续点按播种和浇水，22 秒后收番茄。南边栈桥等浮标下沉再收竿。点果树捡木材。</p><p>红顶餐厅接单，指针进入绿色时操作三次。背包可制酱，公共仓库的食材也能做菜。右边企鹅收购杂物。</p><p>蓝顶小屋摆家具。点爱心换装、合影，点房间码查看密钥。全员离线时小岛暂停。</p>',
    )
  if (id === 'bag')
    show(
      id,
      '我的背包　' + s.coins + ' 金币',
      '<div class="grid">' +
        items
          .map(
            (k) =>
              '<div class="cell">' +
              img(k) +
              goods[k] +
              '<b>' +
              b[k] +
              '</b></div>',
          )
          .join('') +
        '</div>' +
        button(
          'sauce',
          img('sauce') + '番茄 × 2 制酱',
          'wide primary',
          b.tomato < 2,
        ) +
        button('look', '换装', 'wide') +
        '<p>想和对方分享食材？走到两栋房子之间的木箱存入。</p>',
    )
  if (id === 'store' || id === 'shop') {
    const shop = id === 'shop'
    show(
      id,
      shop ? '阿墨的收购摊' : '公共仓库',
      shop
        ? '<p>“袜子也收，刚好缺个睡袋。”　' + money + '</p>'
        : '<p>每次转移一件，餐厅可直接使用公仓食材。</p>',
    )
    main.innerHTML += items
      .map(
        (k, j) =>
          '<div class="row"><span style="flex:1.6">' +
          img(k) +
          goods[k] +
          ' × ' +
          b[k] +
          '</span>' +
          (shop
            ? button('sell:' + j, '卖 ' + price[k] + img('coin'), '', !b[k])
            : button('give:' + j, '存入', '', !b[k]) +
              button('take:' + j, '取 ' + s!.store[k], '', !s!.store[k])) +
          '</div>',
      )
      .join('')
  }
  if (id === 'kitchen') {
    const c = p.cook?.id === s.order.end ? p.cook : null
    const need = Object.entries(r.cost)
      .map(
        ([k, n]) =>
          goods[k as keyof typeof goods] +
          ' × ' +
          n +
          '（有 ' +
          (b[k as keyof typeof b] + s!.store[k as keyof typeof b]) +
          '）',
      )
      .join(' ')
    const span = 25 + s.level * 5.5
    show(
      id,
      '海风餐厅　Lv.' + s.level,
      '<div class="soft"><div class="row"><strong>' +
        img('dish' + d) +
        ' ' +
        r.name +
        '</strong><span id="timer"></span></div>' +
        guests[s.order.guest] +
        '　' +
        img('coin') +
        r.price +
        '　连单 × ' +
        s.combo +
        '</div>' +
        (c
          ? '<canvas id="stove" width="154" height="53"></canvas>'
          : '<p>' + need + '</p>') +
        (c
          ? '<div class="meter"><i style="left:' +
            (50 - span) +
            '%;width:' +
            span * 2 +
            '%"></i><b id="needle"></b></div><small>指针在绿色区域时点击或按空格</small>' +
            button(
              'hit',
              r.stage[c.hits] + '　' + (c.hits + 1) + ' / 3',
              'wide primary',
            ) +
            button('cancel', '先收锅', 'wide')
          : button('start', '开始烹饪', 'wide primary') +
            '<p>' +
            s.review +
            '</p>' +
            resources +
            (s.level < 3
              ? button(
                  'upgrade:' + s.level,
                  '升级 · ' + 80 * s.level + ' 金币 + 3 木材',
                  'wide',
                ) +
                '<small>' +
                (s.level === 1 ? '解锁茄汁烤鱼，' : '') +
                '扩大火候判定范围</small>'
              : '<p>大师灶台已满级</p>')),
    )
  }
  if (id === 'home') {
    if (view !== id) selected = from = -1
    const sel =
      selected >= 0
        ? (from < 0 ? '购买' : '移动') + furniture[selected] + '，点空位摆放'
        : '选择家具购买，点已摆放的家具可移动'
    show(
      id,
      '海边小屋　Lv.' + s.size,
      resources +
        '<div class="grid floor" style="background:' +
        ['#d99858', '#ac7260', '#68ada1'][s.floor] +
        '">' +
        s.decor
          .map((f, j) =>
            button(
              'cell:' + j,
              f < 0 ? '＋' : img('decor' + f),
              j === from ? 'selected' : '',
            ),
          )
          .join('') +
        '</div><p>' +
        sel +
        '</p><small>每件 18 金币 + 1 木材</small><div class="grid" style="grid-template-columns:repeat(3,1fr)">' +
        furniture
          .map((f, j) =>
            button(
              'pick:' + j,
              f,
              j === selected && from < 0 ? 'selected' : '',
            ),
          )
          .join('') +
        '</div><div class="row">' +
        button('floor', '换地板') +
        (s.size < 3
          ? button(
              'expand:' + s.size,
              '扩建 ' + s.size * 100 + ' 金币 + 5 木材',
            )
          : '') +
        '</div>',
    )
  }
  if (id === 'social') {
    show(
      id,
      '两个人的时光',
      '<p>靠近彼此，点一个动作一起玩。欢呼也可以独自完成。</p><div class="grid">' +
        poses.map((k, j) => button('pose:' + j, k)).join('') +
        '</div>' +
        button('look', '我的衣橱 · 情侣装', 'wide primary'),
    )
  }
  if (id === 'look') {
    const pic = sheet(36, 44, () => place(18, 40, 1, () => person(p, 220)))
    show(
      id,
      '我的衣橱',
      '<div class="row"><img id="portrait" src="' +
        pic.toDataURL() +
        '"><div><p>同款服装编号就是情侣装</p>' +
        button('skin', '肤色 ' + (p.skin + 1)) +
        ' ' +
        button('hair', '发型 ' + (p.hair + 1)) +
        '</div></div><div class="grid">' +
        ['珊瑚红', '海盐蓝', '薄荷绿', '丁香紫', '金橘黄', '桃花粉']
          .map((v, j) =>
            button(
              'dress:' + j,
              j + 1 + ' ' + v,
              p.dress === j ? 'selected' : '',
            ),
          )
          .join('') +
        '</div>',
    )
  }
}
function photo() {
  if (!s || s.people[i].pose !== '合影' || view) return
  const url = scene.toDataURL('image/png')
  show(
    'photo',
    '海岛合影',
    '<img id="photo" src="' +
      url +
      '"><a class="wide" download="island.png" href="' +
      url +
      '">保存到设备</a>',
  )
}
document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest('button')
  if (!el) return
  chime()
  if (!el.dataset.do) return
  const [key, str] = el.dataset.do.split(':'),
    j = Number(str)
  if (key === 'resume') return enter(false, session.code)
  if (key === 'create' || key === 'join') {
    const join = key === 'join'
    show(
      key,
      join ? '加入小岛' : '创建小岛',
      '<input id="name" maxlength="8" placeholder="你的昵称（选填）">' +
        (join
          ? '<input id="code" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="6" autocapitalize="characters" placeholder="6 位房间码"><input id="token" type="password" autocomplete="off" placeholder="换设备回岛时填写个人密钥">'
          : '<p>创建后，点左上角的房间码邀请另一半。</p>') +
        button('enter', '出发上岛', 'wide primary'),
    )
    return
  }
  if (key === 'enter') {
    const code = $<HTMLInputElement>('code')?.value.trim().toUpperCase() || ''
    if (view === 'join' && code.length !== 6) return info('请输入 6 位房间码')
    return enter(
      view === 'create',
      code,
      $<HTMLInputElement>('name').value,
      $<HTMLInputElement>('token')?.value.trim(),
    )
  }
  if (!s) return
  const p = s.people[i]
  switch (key) {
    case 'exit':
      socket.disconnect()
      welcome()
      break
    case 'secret': {
      const input = $<HTMLInputElement>('secret')
      input.type = input.type === 'text' ? 'password' : 'text'
      input.select()
      break
    }
    case 'look':
      panel(key)
      break
    case 'skin':
      act('look', (p.skin + 1) % 3, p.hair, p.dress)
      break
    case 'hair':
      act('look', p.skin, (p.hair + 1) % 4, p.dress)
      break
    case 'dress':
      act('look', p.skin, p.hair, j)
      break
    case 'pose':
      act('pose', j)
      close()
      if (j === 4) setTimeout(photo, 650)
      break
    case 'pick':
      selected = j
      from = -1
      panel('home')
      break
    case 'cell':
      if (s.decor[j] >= 0) {
        from = j
        selected = s.decor[j]
        panel('home')
      } else if (selected >= 0) {
        if (from >= 0) act('move', j, from, selected)
        else act('buy', j, selected)
        from = selected = -1
      } else info('先在下方选择家具')
      break
    default:
      act(key, Number.isInteger(j) ? j : undefined)
  }
})
const keys = new Set<string>()
let dx = 0,
  dy = 0,
  stick = -1,
  heartbeat = 0
function send(x: number, y: number) {
  dx = x
  dy = y
  if (s && socket.connected) socket.volatile.emit('move', x, y)
}
function stop() {
  keys.clear()
  stick = -1
  stickKnob.style.transform = ''
  if (s) send(0, 0)
}
function keyMove() {
  const k = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  send(
    k('d', 'arrowright') - k('a', 'arrowleft'),
    k('s', 'arrowdown') - k('w', 'arrowup'),
  )
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (k === 'escape') return close()
  if (view) {
    if (k === 'enter' && !s)
      $('overlay').querySelector<HTMLButtonElement>('[data-do=enter]')?.click()
    if (k === ' ' && view === 'kitchen') {
      e.preventDefault()
      if (!e.repeat)
        $('overlay')
          .querySelector<HTMLButtonElement>('[data-do=hit],[data-do=start]')
          ?.click()
    }
    return
  }
  if (!s) return
  if (
    [
      'arrowright',
      'arrowleft',
      'arrowdown',
      'arrowup',
      'w',
      'a',
      's',
      'd',
    ].includes(k)
  ) {
    e.preventDefault()
    keys.add(k)
    if (!e.repeat) keyMove()
  }
  if (k === 'e' || k === ' ') {
    e.preventDefault()
    if (!e.repeat) interact()
  }
  if (k === 'b') panel('bag')
})
window.addEventListener('keyup', (e) => {
  if (keys.delete(e.key.toLowerCase())) keyMove()
})
window.addEventListener('blur', stop)
const joystick = $('joystick'),
  stickKnob = joystick.querySelector('i')!
function drag(e: PointerEvent) {
  if (e.pointerId !== stick) return
  const r = joystick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2
  const len = Math.max(r.width * 0.3, Math.hypot(x, y))
  dx = x / len
  dy = y / len
  stickKnob.style.transform =
    'translate(' + dx * r.width * 0.28 + 'px,' + dy * r.height * 0.28 + 'px)'
}
joystick.onpointerdown = (e) => {
  if (stick !== -1) return
  stick = e.pointerId
  joystick.setPointerCapture(stick)
  drag(e)
  send(dx, dy)
}
joystick.onpointermove = drag
function release(e: PointerEvent) {
  if (e.pointerId === stick) stop()
}
joystick.onlostpointercapture = release
joystick.onpointercancel = release
joystick.onpointerup = release
function pause() {
  stop()
  if (s) socket.disconnect()
}
function wake() {
  if (document.hidden) return
  resize()
  if (s && !socket.connected) socket.connect()
}
window.addEventListener('pagehide', pause)
window.addEventListener('pageshow', wake)
window.addEventListener('online', wake)
document.addEventListener('visibilitychange', () =>
  document.hidden ? pause() : wake(),
)
document.addEventListener('pointerdown', resumeSound)
window.addEventListener('orientationchange', () => {
  stop()
  setTimeout(resize, 240)
})
window.visualViewport?.addEventListener('resize', () => {
  document.documentElement.style.setProperty(
    '--visible',
    window.visualViewport!.height + 'px',
  )
  document.documentElement.style.setProperty(
    '--offset',
    window.visualViewport!.offsetTop + 'px',
  )
})
scene.onpointerdown = (e) => {
  if (!s || view || !socket.connected || stick !== -1) return
  const pt = {
    x: (e.clientX / innerWidth) * scene.width - origin.ox,
    y: (e.clientY / innerHeight) * scene.height - origin.oy,
  }
  const target = spots
    .map((a) => {
      const tall = ['home', 'kitchen'].includes(a.id),
        tree = a.id.startsWith('tree')
      const distance = dist(
        {
          x: a.x,
          y:
            a.y -
            (tall
              ? 32
              : tree
                ? 23
                : a.id === 'fish' || a.id.startsWith('plot')
                  ? 0
                  : 10),
        },
        pt,
      )
      return {
        id: a.id,
        distance,
        hit: tall
          ? Math.abs(a.x - pt.x) < 38 && pt.y > a.y - 66 && pt.y < a.y + 6
          : distance <
            (tree
              ? 20
              : a.id === 'fish'
                ? 26
                : a.id.startsWith('plot')
                  ? 13
                  : 15),
      }
    })
    .filter((a) => a.hit)
    .sort((a, b) => a.distance - b.distance)[0]
  socket.emit('go', pt.x, pt.y, target?.id)
}
function resize() {
  const scale = s
    ? Math.min(495 / innerWidth, 310 / innerHeight)
    : 270 / innerHeight
  const ratio = s ? Math.max(scale, 190 / innerHeight) : scale
  scene.width = Math.round(innerWidth * ratio)
  scene.height = Math.round(innerHeight * ratio)
  use(ctx)
}
window.onresize = resize
function frame(now: number) {
  const dt = now - last
  if (dt < (s ? 16 : 31)) {
    requestAnimationFrame(frame)
    return
  }
  last = now
  if (!s) titleScene(scene.width, now)
  else {
    const p = s.people[i],
      t = s.time + Math.min(100, now - stamp)
    const { day, text, hour } = clock(t)
    if ((dx || dy) && now - heartbeat > 82) {
      heartbeat = now
      send(dx, dy)
    }
    players.forEach((a, j) => {
      const b = s!.people[j],
        k = 1 - Math.exp(-dt / 43)
      moving[j] = dist(a, b) > 0.55
      a.x += (b.x - a.x) * k
      a.y += (b.y - a.y) * k
    })
    origin = mapScene(
      s,
      i,
      online,
      t,
      players,
      moving,
      scene.width,
      scene.height,
    )
    update(
      $('info'),
      img(hour > 6 && hour < 18 ? 'sun' : 'moon') +
        '第 ' +
        day +
        ' 天　' +
        text +
        '　' +
        img('coin') +
        s.coins,
    )
    update(
      $('room'),
      socket.connected
        ? '房间 ' + s.code + ' · ' + online.filter(Boolean).length + '/2'
        : '正在重连…',
    )
    const near = nearest(p)
    if (p.bite && p.bite < t && lastBite !== p.bite) {
      lastBite = p.bite
      chime('鱼')
      info('咬钩了！快收竿')
    }
    const cooking = s.people[1 - i]?.cook
    if (cooking?.id === s.order.end && online[1 - i]) {
      $('hint').hidden = false
      update(
        $('hint'),
        img('dish' + s.order.dish) + ' 搭档烹饪中　' + cooking.hits + ' / 3',
      )
    } else {
      $('hint').hidden = t > 12000
      update($('hint'), '点击设施自动前往 · WASD 移动 · E 互动')
    }
    let label = near?.label || '手册'
    if (near?.id.startsWith('plot')) {
      const b = s.beds[Number(near.id.slice(4))]
      label = !b
        ? '播种'
        : b < 0
          ? '浇水'
          : b <= t
            ? '收获'
            : Math.ceil((b - t) / 1000) + ' 秒'
    }
    if (near?.id === 'fish')
      label = p.bite ? (t >= p.bite ? '收竿！' : '等咬钩') : '抛竿'
    update($('use'), label)
    if (view === 'kitchen') {
      $('timer').textContent =
        Math.max(0, Math.ceil((s.order.end - t) / 1000)) + ' 秒'
      if ($('needle') && p.cook) {
        $('needle').style.left = meter(t - p.cook.start) * 100 + '%'
        stove($<HTMLCanvasElement>('stove'), p, t, s.order.dish)
      }
    }
  }
  requestAnimationFrame(frame)
}
logo($<HTMLCanvasElement>('logo'))
welcome()
requestAnimationFrame(frame)

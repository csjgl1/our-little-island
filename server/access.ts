import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import express from 'express'

const passwords = [
  process.env.ISLAND_KEY_A || '',
  process.env.ISLAND_KEY_B || '',
]
export const guarded = passwords.some(Boolean)
if (
  guarded ||
  process.env.NODE_ENV === 'production' ||
  process.env.CODESPACES === 'true'
) {
  if (
    passwords.some((k) => k.length < 16 || k !== k.trim() || k.length > 128) ||
    passwords[0] === passwords[1]
  ) {
    throw Error(
      'Provide two different random ISLAND_KEY_A and ISLAND_KEY_B (16–128 characters each).',
    )
  }
}
const sha = (v: string) => createHash('sha256').update(v).digest()
const keys = passwords.map(sha)
const signingKey = sha(JSON.stringify(passwords))
const sign = (payload: string) =>
  createHmac('sha256', signingKey).update(payload).digest('hex')
const ttl = 30 * 86400

// Cookies are scoped to this deployment and expire even if a client ignores Max-Age.
export function seat(req: IncomingMessage) {
  if (!guarded) return -1
  const cookie = req.headers.cookie
    ?.split(/; */)
    .find((c) => c.startsWith('island_auth='))
    ?.slice(12)
  if (
    !cookie ||
    !/^([01])\.\d{10,15}\.[0-9a-f]{32}\.[0-9a-f]{64}$/.test(cookie)
  )
    return -1
  const [id, expires, nonce, mac] = cookie.split('.')
  const expected = sign([id, expires, nonce].join('.'))
  if (
    +expires <= Date.now() ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  )
    return -1
  return Number(id)
}
const login = (
  msg = '',
) => `<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>我们的岛屿 · 私人试玩</title>
<style>*{box-sizing:border-box}body{min-height:100dvh;margin:0;display:grid;place-items:center;background:linear-gradient(#7ad8fa,#36bdca);color:#603b33;font:16px system-ui;padding:16px}form{width:min(372px,100%);background:#fff3cd;padding:20px 25px;border:3px solid #804632;border-radius:24px;box-shadow:0 6px #804632}h1{font-size:24px;margin:0}p{font-size:15px}input,button{font:inherit;color:inherit;border-radius:14px;border:2px solid #804632;padding:12px;width:100%;margin:6px 0}button{background:#ffac42;font-weight:bold;box-shadow:0 3px #804632}</style>
<form method="post" action="/unlock"><h1>我们的岛屿</h1><p>私人试玩 · 两个人各用自己的口令，进入后再输入房间码。</p>
<label>个人口令<input name="key" type="password" autocomplete="current-password" required maxlength="128"></label>
${msg ? '<p role="alert">' + msg + '</p>' : ''}<button>进入小岛</button></form></html>`

export function protect(app: express.Express) {
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' wss: ws:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
    })
    if (
      req.headers['sec-fetch-site'] === 'cross-site' &&
      req.method !== 'GET'
    ) {
      res.sendStatus(403)
      return
    }
    next()
  })
  if (!guarded) return
  let remaining = 20,
    reset = 0
  app.post(
    '/unlock',
    express.urlencoded({ extended: false, limit: '1kb', parameterLimit: 2 }),
    (req, res) => {
      if (Date.now() > reset) {
        remaining = 20
        reset = Date.now() + 60000
      }
      if (remaining <= 0) {
        res.status(429).send(login('尝试次数过多，请稍等一分钟。'))
        return
      }
      const guess = sha(typeof req.body?.key === 'string' ? req.body.key : '')
      const id = keys.map((k) => timingSafeEqual(k, guess)).indexOf(true)
      if (id < 0) {
        remaining--
        res.status(401).send(login('个人口令不正确，请检查后重试。'))
        return
      }
      const payload = [
        id,
        Date.now() + ttl * 1000,
        randomBytes(16).toString('hex'),
      ].join('.')
      res.cookie('island_auth', payload + '.' + sign(payload), {
        maxAge: ttl * 1000,
        httpOnly: true,
        secure:
          process.env.NODE_ENV === 'production' ||
          req.secure ||
          req.headers['x-forwarded-proto'] === 'https',
        sameSite: 'lax',
        path: '/',
      })
      res.redirect(303, '/')
    },
  )
  app.use((req, res, next) => {
    if (seat(req) >= 0) {
      next()
      return
    }
    if (req.method === 'GET' && req.path === '/') res.type('html').send(login())
    else res.sendStatus(401)
  })
  app.post('/logout', (_req, res) => {
    res.clearCookie('island_auth')
    res.redirect(303, '/')
  })
}

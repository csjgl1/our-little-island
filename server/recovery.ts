// Emergency copies for a host with ephemeral disk. Never replace an existing save.
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
const key = createHash('sha256')
  .update(
    JSON.stringify([
      'island-recovery-v1',
      process.env.ISLAND_KEY_A,
      process.env.ISLAND_KEY_B,
    ]),
  )
  .digest()
export function seal(data: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}
export function recoverEmpty(db: DatabaseSync, code: string, copy: unknown) {
  if (
    typeof copy !== 'string' ||
    !copy ||
    db.prepare('SELECT 1 FROM islands LIMIT 1').get()
  )
    return false
  try {
    const buf = Buffer.from(copy, 'base64url')
    const decrypt = createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12))
    decrypt.setAuthTag(buf.subarray(12, 28))
    const data = Buffer.concat([
      decrypt.update(buf.subarray(28)),
      decrypt.final(),
    ]).toString('utf8')
    if (JSON.parse(data).s.code !== code) return false
    db.prepare('INSERT INTO islands(code,data) VALUES(?,?)').run(code, data)
    return true
  } catch {
    return false
  }
}

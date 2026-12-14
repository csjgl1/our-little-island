// Some hosts attach a fresh volume owned by root. Grant only the dedicated
// data directory to the node account, then permanently drop privileges.
import { mkdirSync, chownSync } from 'node:fs'
if (process.getuid?.() === 0) {
  const dir = process.env.DATA_DIR
  if (!['/data', '/data/island'].includes(dir))
    throw Error('Expected Docker volume at /data')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  chownSync(dir, 1000, 1000)
  process.setgroups([])
  process.setgid(1000)
  process.setuid(1000)
}
await import('./main.ts')

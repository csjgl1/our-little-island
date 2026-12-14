import { DatabaseSync, backup } from 'node:sqlite'
import {
  mkdirSync,
  renameSync,
  readdirSync,
  unlinkSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'

export function snapshots(db: DatabaseSync, dir: string) {
  const dest = join(dir, 'backups')
  mkdirSync(dest, { recursive: true, mode: 0o700 })
  const rolling = () =>
    readdirSync(dest)
      .filter((k) => /^island-\d{13}\.sqlite$/.test(k))
      .sort()
  let pending: Promise<string> | undefined
  let failed = false
  async function capture() {
    const final = join(dest, 'island-' + Date.now() + '.sqlite')
    const part = final + '.part'
    try {
      await backup(db, part)
      const copy = new DatabaseSync(part, { readOnly: true })
      try {
        if (copy.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok')
          throw Error('backup validation failed')
      } finally {
        copy.close()
      }
      renameSync(part, final)
      for (const name of rolling().slice(0, -14)) unlinkSync(join(dest, name))
      failed = false
      return final
    } catch (e) {
      failed = true
      if (existsSync(part)) unlinkSync(part)
      throw e
    }
  }
  function now() {
    return (pending ??= capture().finally(() => {
      pending = undefined
    }))
  }
  function schedule() {
    const latest = rolling().at(-1)
    if (latest && Date.now() - Number(latest.slice(7, 20)) < 6 * 3600000) return
    if (db.prepare('SELECT 1 FROM islands LIMIT 1').get())
      void now().catch(() =>
        console.error('Snapshot failed. Check free disk space.'),
      )
  }
  schedule()
  const timer = setInterval(schedule, 60000)
  timer.unref()
  return {
    now,
    healthy: () => !failed,
    stop: async () => {
      clearInterval(timer)
      await pending?.catch(() => {})
    },
  }
}

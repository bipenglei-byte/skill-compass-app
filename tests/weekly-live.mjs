// Explicit network smoke test. Never runs installed skills or touches the user's skill folders.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'compass-weekly-'))
process.env.COMPASS_HOME = scratch
const { board, deploy } = await import('../weekly.mjs')
const { db, scan } = await import('../core.mjs')
try {
  const b = await board.update(true)
  assert.equal(b.rows.length, 10, b.error)
  for (const x of b.rows) {
    try {
      await deploy(x.id)
      const i = scan().items.find((i) => i.name === x.name)
      assert.equal(i.status, '本地收录')
      assert(i.file.startsWith(scratch + path.sep))
      await assert.rejects(deploy(x.id), /同名/)
      console.log('installed', x.name, x.files, x.stars)
    } catch (e) {
      console.error(x.name, e.message.slice(0, 130))
      process.exitCode = 1
    }
  }
} finally {
  db.close()
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
}

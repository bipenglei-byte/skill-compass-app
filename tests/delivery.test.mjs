import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { unzipSync } from 'fflate'
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'compass-delivery-'))
process.env.COMPASS_HOME = temp
const { targets } = await import('../targets.mjs')
const { roots, scan, db } = await import('../core.mjs')
const { local, compass } = await import('../delivery.mjs')
const dir = path.join(roots[0], 'example')
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(
  path.join(dir, 'SKILL.md'),
  '---\nname: example\ndescription: example tool\n---\n',
)
fs.writeFileSync(path.join(dir, '示例.txt'), '测试')
const { id } = scan().items[0]
test('目标仅允许预设选项，且独立判重', async () => {
  await assert.rejects(local(id, '../invalid'), /有效/)
  await assert.rejects(local(id, 'codex'), /同名/)
  for (const target of targets.slice(1)) {
    assert(target.dir.startsWith(temp + path.sep))
    await local(id, target.id)
    assert.equal(
      fs.readFileSync(path.join(target.dir, 'example', '示例.txt'), 'utf8'),
      '测试',
    )
    await assert.rejects(local(id, target.id), /同名/)
  }
  assert.equal(scan().items.length, targets.length)
})
test('导出包含技能目录和资源，敏感文件触发拒绝', async () => {
  const zip = unzipSync((await local(id, 'zip')).zip)
  assert.equal(Buffer.from(zip['example/示例.txt']).toString(), '测试')
  assert(zip['example/SKILL.md'])
  fs.writeFileSync(path.join(dir, '.env'), 'dummy')
  await assert.rejects(local(id, 'zip'), /隐藏/)
})
test('指南针入口只写目标客户端，不打包个人路径和规则', async () => {
  await compass('claude-code')
  const f = path.join(temp, '.claude/skills/skill-compass/SKILL.md')
  assert.match(fs.readFileSync(f, 'utf8'), /cli\.mjs/)
  assert(!fs.existsSync(path.join(temp, '.codex/AGENTS.md')))
  await assert.rejects(compass('zip'), /GitHub/)
  await assert.rejects(
    local(scan().items.find((x) => x.name === 'skill-compass').id, 'zip'),
    /设置/,
  )
})
test('DeepSeek 和 WorkBuddy 的指南针入口可被重新扫描，且不修改 Codex 规则', async () => {
  for (const [id, folder] of [
    ['deepseek', '.dsh'],
    ['workbuddy', '.workbuddy'],
  ]) {
    await compass(id)
    const file = path.join(temp, folder, 'skills/skill-compass/SKILL.md')
    assert.match(fs.readFileSync(file, 'utf8'), /cli\.mjs/)
    assert.equal(scan().items.find((x) => x.file === file).target, id)
    await assert.rejects(compass(id), /同名/)
  }
  assert(!fs.existsSync(path.join(temp, '.codex/AGENTS.md')))
})
test('DSH_HOME 只在未设置测试主目录时生效', async () => {
  const prev = process.env.DSH_HOME
  try {
    process.env.DSH_HOME = path.join(temp, 'custom-dsh')
    const isolated = await import('../targets.mjs?isolated')
    assert.equal(
      isolated.targets.find((t) => t.id === 'deepseek').dir,
      path.join(temp, '.dsh/skills'),
    )
    delete process.env.COMPASS_HOME
    const custom = await import('../targets.mjs?custom')
    assert.equal(
      custom.targets.find((t) => t.id === 'deepseek').dir,
      path.join(temp, 'custom-dsh/skills'),
    )
  } finally {
    process.env.COMPASS_HOME = temp
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
  }
})
test.after(() => {
  db.close()
  fs.rmSync(temp, { recursive: true, force: true })
})

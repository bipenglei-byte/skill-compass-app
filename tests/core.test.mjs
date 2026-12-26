import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
const home = fs.mkdtempSync(path.join(tmpdir(), 'compass-check-'))
process.env.COMPASS_HOME = home
const { scan, roots, db, prefs, record, search } = await import('../core.mjs')
const { install, status, toggle, remove } = await import('../install.mjs')
for (const dir of roots) fs.mkdirSync(dir, { recursive: true })
const make = (dir, key, name, desc = 'fixture') => {
  const sub = path.join(dir, key)
  fs.mkdirSync(sub, { recursive: true })
  const file = path.join(sub, 'SKILL.md')
  fs.writeFileSync(
    file,
    '---\nname: ' + name + '\ndescription: ' + desc + '\n---\n',
  )
  return file
}
test('索引、兼容解析、异常、重名、插件和增量更新', () => {
  const f = make(roots[0], 'a', 'alpha', '|\n  markdown\n  second line')
  make(roots[0], 'b', 'alpha')
  make(roots[0], 'a-entry-backup-2026', 'alpha')
  make(roots[0], 'c', 'unquoted', 'Description: has colon')
  make(roots[0], 'bad', 'bad', '[')
  make(roots[2], 'plugin', 'cacheonly')
  const { items } = scan()
  assert.equal(items.length, 6)
  assert.equal(
    items.find((x) => x.file === f).original,
    'markdown\nsecond line',
  )
  assert.equal(items.filter((x) => x.status === '本地收录').length, 2)
  assert.equal(items.filter((x) => x.backup).length, 1)
  assert.equal(items.filter((x) => x.warning).length, 1)
  assert.equal(items.filter((x) => x.error).length, 1)
  assert.equal(search(items, 'cacheonly').hits.length, 0)
  assert.equal(scan().changed, 0)
  make(roots[1], 'new', 'new-a')
  assert.equal(search(scan().items, 'new-a').mode, 'exact')
  const file = make(roots[1], 'new', 'renamed')
  assert.equal(search(scan().items, 'new-a').mode, 'none')
  assert.equal(search(scan().items, 'renamed').mode, 'exact')
  fs.unlinkSync(file)
  assert.equal(search(scan().items, 'renamed').mode, 'none')
})
test('新技能可仅凭自己的说明自动分类，修改时重新归类', () => {
  const file = make(
    roots[1],
    'my-private-tool',
    'custom-tool',
    'Organize research papers and citations',
  )
  const row = () => scan().items.find((x) => x.file === file)
  assert.equal(row().group, '学术研究')
  make(roots[1], 'my-private-tool', 'custom-tool', '从原始数据生成电子表格')
  assert.equal(row().group, '办公效率')
})
test('精确检索、中文问法和排除条件', () => {
  for (const x of [
    'reframe',
    'paper-slide-deck',
    'pptx',
    'xhs-prepublish-check',
    'xhs-title-writer',
  ])
    make(roots[0], x, x)
  const { items } = scan()
  const top = (q) =>
    items.find((x) => x.id === search(items, q).hits[0]?.id)?.name
  assert.equal(top('$reframe'), 'reframe')
  assert.equal(top('模糊想法整理成需求'), 'reframe')
  assert.equal(top('笔记发出去合适吗'), 'xhs-prepublish-check')
  assert.equal(top('小红书标题'), 'xhs-title-writer')
  assert.equal(top('可编辑公式答辩'), 'pptx')
  assert.ok(
    !search(items, '答辩').hits.find(
      (h) => items.find((i) => i.id === h.id).name === 'paper-slide-deck',
    ),
  )
  assert.equal(search(items, '今天心情不错').mode, 'none')
})
test('收藏和记录不保存任务原文', () => {
  record('abc', '收藏')
  record('abc', '复制')
  assert.deepEqual(prefs().favorites, ['abc'])
  assert.deepEqual(Object.keys(prefs().history[0]), ['id', 'action', 'time'])
  record('abc', '取消收藏')
  assert.equal(prefs().favorites.length, 0)
})
test('重复安装、开关、卸载保留原始字节和新增文字', () => {
  const file = path.join(home, '.codex', 'AGENTS.md')
  const initial = '自定义指令\r\nsecond'
  fs.writeFileSync(file, initial)
  install()
  install()
  assert.equal(status().enabled, true)
  toggle(false)
  assert.equal(fs.readFileSync(file, 'utf8'), initial)
  toggle(true)
  fs.appendFileSync(file, '新增指令')
  remove()
  assert.equal(fs.readFileSync(file, 'utf8'), initial + '\n新增指令')
  assert.equal(status().installed, false)
  fs.unlinkSync(file)
  install()
  remove()
  assert(!fs.existsSync(file))
})
test('遇到同名入口时拒绝覆盖', () => {
  const f = make(roots[1], 'skill-compass', 'other')
  const original = fs.readFileSync(f)
  assert.throws(install)
  assert.deepEqual(fs.readFileSync(f), original)
})
test.after(() => {
  db.close()
  fs.rmSync(home, { recursive: true, force: true })
})

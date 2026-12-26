import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'compass-week-unit-'))
process.env.COMPASS_HOME = temp
const { deploy, makeBoard, parseWeekly, fetchBoard, manifest, safePath } =
  await import('../weekly.mjs')
const { db, roots } = await import('../core.mjs')
const html = (name, stars) =>
  '<article class="Box-row"><h2><a href="/org/' +
  name +
  '">Agent skill</a></h2><span>' +
  stars +
  ' stars this week</span></article>'
test('周增量、按仓库去重、降序前十、没有按总数补位', async () => {
  const raw =
    Array.from({ length: 14 }, (_, i) =>
      html('skill-' + i, String(i + 1)),
    ).join('') +
    html('skills', '2,100') +
    html('no', '20').replace('this week', 'today')
  assert.equal(parseWeekly(raw, '').length, 15)
  const r = await fetchBoard(
    null,
    async () => raw,
    async (e) => ({ ...e, name: e.repo }),
  )
  assert.equal(r.rows.length, 10)
  assert.deepEqual(
    r.rows.map((x) => x.stars),
    [2100, 14, 13, 12, 11, 10, 9, 8, 7, 6],
  )
})
test('离线保留带时间的缓存，短时间刷新合并', async () => {
  const file = path.join(temp, 'week.json'),
    stamp = Date.now() - 7200000
  fs.writeFileSync(file, JSON.stringify({ stamp, rows: [{ id: 'cached' }] }))
  let tries = 0
  const b = makeBoard(async () => {
    tries++
    throw Error('offline')
  }, file)
  await Promise.all([b.update(true), b.update(true)])
  assert.equal(b.view().stamp, stamp)
  assert.equal(b.view().rows[0].id, 'cached')
  assert.match(b.view().error, /快照/)
  assert.equal(tries, 1)
})
const dir = 'skills/alpha',
  ref = 'a'.repeat(40)
const payload = Buffer.from(
  '---\nname: alpha\ndescription: a demo\n---\nsample',
)
const f = {
  path: dir + '/SKILL.md',
  mode: '100644',
  type: 'blob',
  sha: ref,
  size: payload.length,
}
const t = { sha: ref, tree: [f] }
const entry = {
  id: 'alpha',
  name: 'alpha',
  repo: 'org/demo',
  ref,
  dir,
  original: 'a demo',
  files: 1,
  size: payload.length,
}
const b = { view: () => ({ rows: [entry], stamp: Date.now() }) }
test('拒绝异常路径、符号链接、可执行文件和嵌套技能', () => {
  for (const p of [
    '..',
    'C:/tmp',
    '/root',
    'CON',
    'x\\..\\y',
    'hello.',
    'a//b',
  ])
    assert(!safePath(p))
  for (const bad of [
    { path: dir + '/../SKILL.md' },
    { path: dir + '/safe/skill.md' },
    { mode: '120000', path: dir + '/link' },
    { path: dir + '/a.exe' },
  ])
    assert.throws(() =>
      manifest({ sha: ref, tree: [f, { ...f, ...bad }] }, dir),
    )
})
test('拒绝任意仓库、过期条目、不匹配版本及元数据，失败不留半成品', async () => {
  await assert.rejects(deploy('arbitrary', b), /刷新/)
  await assert.rejects(
    deploy('alpha', { view: () => ({ rows: [entry], stamp: 1 }) }),
    /刷新/,
  )
  await assert.rejects(
    deploy('alpha', b, async () => ({ ...t, sha: '0'.repeat(40) })),
    /版本/,
  )
  await assert.rejects(
    deploy(
      'alpha',
      b,
      async () => t,
      async () => Buffer.from('broken'),
    ),
    /文件头/,
  )
  assert(!fs.existsSync(path.join(roots[0], 'alpha')))
})
test('并发与重试均不会覆盖同名技能', async () => {
  const run = () =>
    deploy(
      'alpha',
      b,
      async () => t,
      async () => payload,
    )
  const pair = await Promise.allSettled([run(), run()])
  assert.equal(pair.filter((a) => a.status === 'fulfilled').length, 1)
  await assert.rejects(run(), /同名/)
  assert.deepEqual(
    fs.readFileSync(path.join(roots[0], 'alpha', 'SKILL.md')),
    payload,
  )
})
test.after(() => {
  db.close()
  fs.rmSync(temp, { recursive: true, force: true })
})

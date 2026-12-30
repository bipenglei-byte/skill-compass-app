import fs from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { spawn, execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
const home = fs.mkdtempSync(path.join(tmpdir(), 'skill-compass-ui-'))
const env = {
  ...process.env,
  COMPASS_AUTO_SYNC: '0',
  COMPASS_HOME: home,
  COMPASS_PORT: '48629',
}
const origin = 'http://127.0.0.1:48629'
const cli = (...args) =>
  JSON.parse(
    execFileSync(process.execPath, ['cli.mjs', ...args], {
      env,
      encoding: 'utf8',
    }),
  )
const folder = path.join(home, '.codex', 'skills')
function add(n) {
  fs.mkdirSync(path.join(folder, n), { recursive: true })
  fs.writeFileSync(
    path.join(folder, n, 'SKILL.md'),
    '---\nname: ' + n + '\ndescription: minimal\n---',
  )
}
for (const n of [
  'reframe',
  'xhs-title-writer',
  'pptx',
  'ppt-master',
  'xhs-prepublish-check',
  'imagegen',
  'architect',
])
  add(n)
cli('install')
const p = spawn(process.execPath, ['server.mjs'], {
  env,
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await new Promise((ok, no) => {
    p.stdout.once('data', ok)
    p.once('exit', () => no(Error('实例占用')))
  })
  assert.equal(
    (await fetch(origin + '/api/toggle', { method: 'POST', body: '{}' }))
      .status,
    403,
  )
  assert.equal(
    (
      await fetch(origin + '/api/library', {
        headers: { Origin: 'https://example.com' },
      })
    ).status,
    403,
  )
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 1280, height: 900 },
  })
  page.setDefaultTimeout(4500)
  const err = []
  page.on('pageerror', (e) => err.push(e.message))
  await page.goto(origin)
  const btn = (s) => page.getByRole('button', { name: s, exact: true }).first()
  const nav = (s) => page.locator('.nav').filter({ hasText: s }).first().click()
  const search = (s) => page.getByLabel('搜索技能').fill(s)
  const first = page.locator('.card').first()
  await first.waitFor()
  await page.keyboard.press('Control+k')
  await page.locator('.palette').waitFor()
  await page.keyboard.press('Escape')
  await btn('收藏').click()
  await btn('取消收藏').waitFor()
  await page.reload()
  await btn('取消收藏').waitFor()
  await nav('我的收藏')
  assert.equal(await page.locator('.card').count(), 1)
  await nav('探索')
  await btn('加入对比').click()
  await btn('加入对比').click()
  await nav('技能对比')
  assert.equal(await page.locator('.panel .glyph').count(), 2)
  await nav('探索')
  await search('发前帮我看')
  await first.getByText('小红书发布前检查', { exact: true }).waitFor()
  await first.getByText('复制调用').click()
  await page.waitForFunction(async () =>
    (await navigator.clipboard.readText()).startsWith('$xhs-prepublish-check'),
  )
  await first.locator('.title').click()
  assert.equal(await page.locator('.example').count(), 3)
  await page.locator('.example').first().click()
  await page.waitForFunction(
    async () => (await navigator.clipboard.readText()).length > 30,
  )
  const panel = page.locator('dialog .deploy')
  await panel.locator('select').selectOption('cursor')
  await panel.locator('.deploy-action').click()
  await panel.getByText(/已安装到 Cursor/).waitFor()
  assert(
    fs.existsSync(
      path.join(home, '.cursor/skills/xhs-prepublish-check/SKILL.md'),
    ),
  )
  for (const [target, folder, label] of [
    ['deepseek', '.dsh', 'DeepSeek Harness'],
    ['workbuddy', '.workbuddy', 'WorkBuddy'],
  ]) {
    await panel.locator('select').selectOption(target)
    await panel.locator('.deploy-action').click()
    await panel.getByText('已安装到 ' + label, { exact: false }).waitFor()
    assert(
      fs.existsSync(
        path.join(home, folder, 'skills/xhs-prepublish-check/SKILL.md'),
      ),
    )
    assert(await panel.locator('.deploy-action').isDisabled())
  }
  await panel.locator('select').selectOption('workbuddy-zip')
  await panel.getByText(/选择 ZIP 文件/).waitFor()
  const zip = page.waitForEvent('download')
  await panel.locator('.deploy-action').click()
  assert.equal((await zip).suggestedFilename(), 'xhs-prepublish-check.zip')
  await panel.locator('select').selectOption('zip')
  const download = page.waitForEvent('download')
  await panel.locator('.deploy-action').click()
  assert.equal((await download).suggestedFilename(), 'xhs-prepublish-check.zip')
  await page.keyboard.press('Escape')
  await nav('技能诊断')
  await nav('设置')
  await page.locator('.deploy select').selectOption('claude-code')
  await page.locator('.deploy-action').click()
  await page.getByText(/已安装到 Claude Code/).waitFor()
  assert(
    fs.existsSync(path.join(home, '.claude/skills/skill-compass/SKILL.md')),
  )
  const check = page.getByRole('checkbox').first()
  await check.click()
  await page.waitForFunction(
    () => !document.querySelector('input[type=checkbox]').checked,
  )
  assert.equal(cli('status').enabled, false)
  await check.click()
  await page.waitForFunction(
    () => document.querySelector('input[type=checkbox]').checked,
  )
  assert.equal(cli('status').enabled, true)
  await btn('切换主题').click()
  await nav('全部技能')
  await btn('列表').click()
  await page.setViewportSize({ width: 390, height: 840 })
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await btn('菜单').click()
  await nav('探索')
  await btn('网格').click()
  for (const n of ['local-first', 'local-second', '']) {
    if (n) add(n)
    const previous =
      n === 'local-first' ? null : n ? 'local-first' : 'local-second'
    if (previous) fs.unlinkSync(path.join(folder, previous, 'SKILL.md'))
    await wait(1000)
    const now = (await (await fetch(origin + '/api/library')).json()).items.map(
      (x) => x.name,
    )
    if (n) {
      assert(now.includes(n))
      assert.equal(cli('search', n).mode, 'exact')
    }
    if (previous) {
      assert(!now.includes(previous))
      assert.equal(cli('search', previous).mode, 'none')
    }
  }
  assert.deepEqual(err, [])
  await btn('刷新').click()
  await page.getByText('已重新扫描本地目录').waitFor()
  await btn('菜单').click()
  await nav('设置')
  await btn('停止网页服务').click()
  await page.getByText(/网页服务已停止/).waitFor()
  console.log(
    'PASS: search · clipboard · detail · favorites · compare · toggle · dark/mobile · refresh · watch · CLI · origin checks · shutdown',
  )
} finally {
  await browser?.close()
  if (p.exitCode === null) p.kill()
  await wait(400)
  fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 })
}

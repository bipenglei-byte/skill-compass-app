import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { setTimeout as wait } from 'node:timers/promises'
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'compass-weekly-ui-'))
const origin = 'http://127.0.0.1:48631'
const server = spawn(process.execPath, ['server.mjs'], {
  windowsHide: true,
  env: { ...process.env, COMPASS_HOME: scratch, COMPASS_PORT: '48631' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await new Promise((ok, no) => {
    server.stdout.once('data', ok)
    server.once('exit', () => no(Error('port unavailable')))
  })
  // The server should fetch the board even before a browser visits the app.
  const snapshot = path.join(scratch, '.skill-compass', 'weekly-v1.json')
  for (let n = 0; n < 120 && !fs.existsSync(snapshot); n++) await wait(1000)
  assert(fs.existsSync(snapshot), 'background sync failed')
  console.log(
    'background sync before first visit',
    JSON.parse(fs.readFileSync(snapshot, 'utf8')).rows.length,
  )
  browser = await chromium.launch({ channel: 'msedge' })
  const p = await browser.newPage({ viewport: { width: 1400, height: 920 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(origin)
  await p.locator('.nav').filter({ hasText: 'GitHub 周榜' }).click()
  await p.locator('.wk-card').nth(9).waitFor({ timeout: 60000 })
  assert.equal(await p.locator('.wk-card').count(), 10)
  const first = p.locator('.wk-card').first()
  await first.locator('summary').click()
  await first.getByText(/KB/).waitFor()
  await first.locator('summary').click()
  const one = p
    .locator('.wk-card')
    .filter({ hasText: 'presentation-structure' })
    .first()
  const selected = (await one.count()) ? one : first
  await selected.locator('.wk-install').click()
  await selected.locator('.wk-success').waitFor({ timeout: 60000 })
  const installed = fs.readdirSync(path.join(scratch, '.codex', 'skills'))
  assert.equal(installed.length, 1)
  assert.equal(await selected.locator('.wk-install').isDisabled(), true)
  console.log(
    'one-click',
    installed[0],
    await selected.locator('.wk-success').innerText(),
  )
  for(const [target,folder] of [['deepseek','.dsh'],['workbuddy','.workbuddy']]){
    await p.locator('.destination select').selectOption(target)
    await selected.locator('.wk-install').click()
    await selected.locator('.wk-success').waitFor({ timeout: 60000 })
    assert(fs.existsSync(path.join(scratch,folder,'skills',installed[0],'SKILL.md')))
    assert(await selected.locator('.wk-install').isDisabled())
    console.log('weekly install',target,installed[0])
  }
  await p.locator('.destination select').selectOption('shared/Windsurf')
  assert.equal(await selected.locator('.wk-install').isDisabled(), false)
  await p.locator('.destination select').selectOption('codex')
  await p.reload()
  await p.locator('.wk-install.done').waitFor()
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(280)
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
  await p.locator('.mobile').click()
  await p.locator('.nav').filter({ hasText: '全部技能' }).click()
  await p
    .locator('.slug')
    .getByText(installed[0], { exact: true })
    .first()
    .waitFor({ timeout: 3000 })
  assert.deepEqual(errors, [])
  console.log('passed: install, refresh, local index, mobile, persisted status')
} finally {
  await browser?.close()
  server.kill()
  await wait(360)
  fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 3 })
}

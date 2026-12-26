import fs from 'node:fs'
import path from 'node:path'
import { zipSync } from 'fflate'
import { scan } from './core.mjs'
import { targets, targetList } from './targets.mjs'
import { entry } from './install.mjs'

const pending = new Set()
const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i
function assertDirectory(dir) {
  for (let d = dir; path.dirname(d) !== d; d = path.dirname(d)) {
    if (fs.lstatSync(d, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error('目标路径包含链接，请改用 ZIP。')
  }
}
function check(target, name) {
  assertDirectory(target.dir)
  const names = targetList(scan().items).find((t) => t.id === target.id).names
  if (
    names.includes(name.toLowerCase()) ||
    fs.lstatSync(path.join(target.dir, name), { throwIfNoEntry: false })
  )
    throw Error('已有同名技能，未覆盖。')
}
export async function deliver(id, name, load, ref) {
  if (!/^[a-zA-Z0-9][\w-]{0,63}$/.test(name) || reserved.test(name))
    throw Error('技能名不适合作为目录名。')
  if (id === 'zip') {
    const parts = await load()
    return {
      name,
      zip: zipSync(
        Object.fromEntries(
          parts.map(([key, bytes]) => [name + '/' + key, bytes]),
        ),
        { level: 5 },
      ),
    }
  }
  const target = targets.find((t) => t.id === id)
  if (!target) throw Error('请选择有效的部署目标。')
  const lock = target.dir + '/' + name.toLowerCase()
  if (pending.has(lock)) throw Error('正在安装此技能')
  pending.add(lock)
  let temp
  try {
    check(target, name)
    const parts = await load()
    assertDirectory(target.dir)
    fs.mkdirSync(target.dir, { recursive: true })
    temp = fs.mkdtempSync(
      path.join(path.dirname(target.dir), '.compass-stage-'),
    )
    for (const [key, bytes] of parts) {
      const file = path.join(temp, key)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, bytes, { flag: 'wx' })
    }
    check(target, name)
    fs.renameSync(temp, path.join(target.dir, name))
    temp = null
    return { name, ref, target: id }
  } finally {
    pending.delete(lock)
    if (
      temp &&
      path.dirname(temp) === path.dirname(target.dir) &&
      path.basename(temp).startsWith('.compass-stage-')
    )
      fs.rmSync(temp, { recursive: true, force: true })
  }
}
function pack(dir) {
  const parts = [],
    seen = new Set()
  let total = 0,
    count = 0
  function walk(folder, prefix) {
    for (const f of fs.readdirSync(folder, { withFileTypes: true })) {
      const key = prefix + f.name
      const file = path.join(folder, f.name)
      if (
        ++count > 400 ||
        key.length > 220 ||
        seen.has(key.toLowerCase()) ||
        reserved.test(f.name) ||
        /[<>:"\\|?*\x00-\x1f]|[. ]$|^\s/.test(f.name)
      )
        throw Error('目录过大或包含不兼容的路径。')
      seen.add(key.toLowerCase())
      if (f.isSymbolicLink()) throw Error('技能内含链接，已停止复制。')
      if (
        ['.git', 'node_modules', '__pycache__', '.venv', '.DS_Store'].includes(
          f.name,
        )
      )
        continue
      if (
        f.name.startsWith('.') ||
        /^(credentials|secrets?|id_rsa|id_ed25519|tokens?)(\.|$)|\.(key|pem|pfx|p12|exe|dll|msi|lnk|scr|com|url|db|sqlite|log)$/i.test(
          f.name,
        )
      )
        throw Error('含隐藏文件、潜在凭据或二进制程序，请先检查源目录。')
      if (f.isDirectory()) {
        walk(file, key + '/')
        continue
      }
      const stat = fs.lstatSync(file)
      if (!stat.isFile() || /\/SKILL\.md$/i.test(key))
        throw Error('含嵌套技能或不支持的文件类型。')
      if (parts.length >= 80 || stat.size > 4e6 || (total += stat.size) > 12e6)
        throw Error('技能超过复制上限（80 个文件、单个 4 MB、总计 12 MB）。')
      parts.push([key, fs.readFileSync(file)])
    }
  }
  walk(dir, '')
  if (!parts.some(([key]) => key === 'SKILL.md')) throw Error('缺少 SKILL.md')
  return parts
}
export async function local(id, target) {
  const item = scan().items.find((x) => x.id === id && x.status === '本地收录')
  if (!item || item.name === 'skill-compass')
    throw Error('请从本地库选择可用技能，指南针入口请在设置中安装。')
  return deliver(target, item.name, () => pack(path.dirname(item.file)))
}
export async function compass(target) {
  if (target === 'zip') throw Error('请通过 GitHub Releases 下载完整应用。')
  const content =
    target === 'shared' || target === 'codex'
      ? entry
      : entry
          .replace('via PowerShell', 'via the local shell')
          .replace('nested Codex session', 'nested agent session')
  return deliver(target, 'skill-compass', () => [
    ['SKILL.md', Buffer.from(content)],
  ])
}

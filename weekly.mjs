import fs from 'node:fs'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { parse } from 'yaml'
import { data } from './core.mjs'
import { deliver } from './delivery.mjs'

const languages = [
  '',
  'python',
  'typescript',
  'javascript',
  'shell',
  'html',
  'markdown',
  'go',
  'rust',
]
import { picks } from './weekly-picks.mjs'
const shaPattern = /^[a-f0-9]{40}$/
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const repoPattern = /^[a-z0-9][\w.-]{0,99}\/[a-z0-9][\w.-]{0,99}$/i
const forbidden = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i
export function safePath(s) {
  return (
    typeof s === 'string' &&
    s.length > 0 &&
    s.length < 220 &&
    s
      .split('/')
      .every(
        (p) =>
          /^[\w@.+ -]+$/.test(p) &&
          !/[. ]$/.test(p) &&
          !p.startsWith(' ') &&
          !forbidden.test(p) &&
          !/^\.git$/i.test(p),
      )
  )
}
const digest = (s) => createHash('sha256').update(s).digest('hex').slice(0, 24)
async function get(url, max, time = 14000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(time),
    redirect: 'error',
    headers: {
      'User-Agent': 'Skill-Compass-Weekly/1.1',
      'Accept-Language': 'en-US',
    },
  })
  if (!res.ok) throw Error('GitHub HTTP ' + res.status)
  const blocks = []
  let size = 0
  for await (const chunk of res.body) {
    size += chunk.length
    if (size > max) throw Error('文件超出限制')
    blocks.push(chunk)
  }
  return Buffer.concat(blocks)
}
export function parseWeekly(html, lang) {
  const entries = []
  for (const article of html.match(
    /<article\b[^>]*class="[^"]*Box-row[^"]*"[^>]*>[\s\S]*?<\/article>/gi,
  ) || []) {
    const repo = article.match(/<h2\b[\s\S]*?href="\/([^"]+)"/i)?.[1]
    const text = article.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
    const stars = Number(
      text.match(/([\d,]+) stars? this week/i)?.[1]?.replaceAll(',', ''),
    )
    if (
      !repoPattern.test(repo || '') ||
      !Number.isSafeInteger(stars) ||
      stars < 1
    )
      continue
    const key = repo.toLowerCase()
    if (
      !picks[key] &&
      !/skills?|codex|claude.code|agentic workflow/i.test(text)
    )
      continue
    if (
      /exploit|malware|hacking|pentest|red.team|reverse.api|offensive security/i.test(
        text,
      )
    )
      continue
    entries.push({ repo, stars, lang })
  }
  return entries
}
const proc = promisify(execFile)
async function tree(repo, ref = 'HEAD') {
  if (!repoPattern.test(repo) || (ref !== 'HEAD' && !shaPattern.test(ref)))
    throw Error('仓库地址无效')
  const route = 'repos/' + repo + '/git/trees/' + ref + '?recursive=1'
  let src
  try {
    src = (
      await proc('gh', ['api', '--hostname', 'github.com', route], {
        timeout: 18000,
        maxBuffer: 24 * 1024 * 1024,
        windowsHide: true,
      })
    ).stdout
  } catch {
    src = (
      await get('https://api.github.com/' + route, 24 * 1024 * 1024)
    ).toString()
  }
  const result = JSON.parse(src)
  if (
    !Array.isArray(result.tree) ||
    !shaPattern.test(result.sha) ||
    (ref !== 'HEAD' && result.sha !== ref)
  )
    throw Error('GitHub 未返回可用的版本信息')
  return result
}
async function pool(all, n, job) {
  let cursor = 0
  const result = []
  const jobs = await Promise.allSettled(
    Array.from({ length: Math.min(n, all.length) }, async () => {
      while (cursor < all.length) {
        const index = cursor++
        result[index] = await job(all[index])
      }
    }),
  )
  for (const j of jobs) if (j.status === 'rejected') throw j.reason
  return result
}
export function manifest(t, dir) {
  if (!safePath(dir) || !shaPattern.test(t.sha)) throw Error('目录或版本无效')
  const files = [],
    seen = new Set()
  for (const f of t.tree) {
    if (!f.path.startsWith(dir + '/')) continue
    const key = f.path.slice(dir.length + 1)
    if (!safePath(key) || seen.has(key.toLowerCase()))
      throw Error('包含异常文件路径')
    seen.add(key.toLowerCase())
    if (f.type === 'tree') continue
    if (
      !['100644', '100755'].includes(f.mode) ||
      f.type !== 'blob' ||
      !shaPattern.test(f.sha) ||
      !Number.isSafeInteger(f.size) ||
      f.size < 0 ||
      f.size > 4e6
    )
      throw Error('含链接、子模块或超大文件')
    if (
      /\/SKILL\.md$/i.test(key) ||
      /\.(exe|dll|msi|lnk|scr|com|url)$/i.test(key)
    )
      throw Error('含嵌套技能或二进制程序')
    files.push({ key, sha: f.sha, size: f.size })
  }
  if (
    !files.some((x) => x.key === 'SKILL.md') ||
    files.length > 80 ||
    files.reduce((n, x) => n + x.size, 0) > 12e6
  )
    throw Error('目录不完整或超过安装上限')
  return files
}
async function fileAt(repo, ref, dir, file) {
  if (
    !repoPattern.test(repo) ||
    !shaPattern.test(ref) ||
    !safePath(dir) ||
    !safePath(file.key)
  )
    throw Error('来源路径异常')
  const url =
    'https://raw.githubusercontent.com/' +
    repo +
    '/' +
    ref +
    '/' +
    (dir + '/' + file.key).split('/').map(encodeURIComponent).join('/')
  const content = await get(url, file.size)
  const hash = createHash('sha1')
    .update('blob ' + content.length + '\0')
    .update(content)
    .digest('hex')
  if (
    hash !== file.sha ||
    file.size !== content.length ||
    content
      .subarray(0, 44)
      .toString()
      .startsWith('version https://git-lfs.github.com')
  )
    throw Error('文件与榜单版本不符或使用 Git LFS')
  return content
}
function meta(content) {
  const raw = content
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)?.[1]
  if (!raw || raw.length > 24000) throw Error('文件头无效')
  const m = parse(raw, { maxAliasCount: 0, logLevel: 'error' })
  if (
    typeof m?.name !== 'string' ||
    m.name.length > 64 ||
    !slug.test(m.name) ||
    forbidden.test(m.name) ||
    typeof m.description !== 'string' ||
    !m.description.trim()
  )
    throw Error('技能元数据无效')
  return {
    name: m.name,
    original: m.description.trim().replace(/\s+/g, ' ').slice(0, 600),
  }
}
async function choose(entry, old) {
  const { repo } = entry
  const preferred = picks[repo.toLowerCase()]
  const t = await tree(repo)
  if (old && t.sha === old.ref && (!preferred || old.name === preferred[0]))
    return {
      ...old,
      ...entry,
      ...(preferred ? { title: preferred[1], desc: preferred[2] } : {}),
    }
  const candidates = t.tree.filter(
    (x) =>
      x.type === 'blob' &&
      x.path.endsWith('/SKILL.md') &&
      safePath(x.path) &&
      x.size < 524288 &&
      /(?:^|\/)(?:agent-)?skills\//i.test(x.path) &&
      !/backup|template|example|fixture|exploit|pentest|malware|offensive|hacking|red-team|credential|phishing/i.test(
        x.path,
      ),
  )
  const rank = (x) =>
    (x.path.split('/').at(-2) === preferred?.[0] ? -10000 : 0) + x.path.length
  candidates.sort((a, b) => rank(a) - rank(b))
  for (const x of candidates.slice(0, 3)) {
    try {
      const dir = x.path.slice(0, -9)
      const files = manifest(t, dir)
      if (t.truncated && !t.tree.some((f) => f.path > dir + '0')) continue
      const m = meta(
        await fileAt(
          repo,
          t.sha,
          dir,
          files.find((f) => f.key === 'SKILL.md'),
        ),
      )
      if (m.name !== dir.split('/').at(-1) || m.name === 'skill-compass')
        continue
      const known = m.name === preferred?.[0]
      return {
        ...entry,
        ...m,
        dir,
        ref: t.sha,
        id: digest(repo + t.sha + dir),
        title: known ? preferred[1] : m.name,
        desc: known ? preferred[2] : m.original,
        files: files.length,
        size: files.reduce((n, f) => n + f.size, 0),
      }
    } catch {}
  }
  return null
}
export async function fetchBoard(
  old,
  readPage = async (lang) =>
    (
      await get(
        'https://github.com/trending' +
          (lang ? '/' + lang : '') +
          '?since=weekly',
        3e6,
      )
    ).toString(),
  pick = choose,
) {
  const pages = await pool(languages, 4, async (lang) => {
    try {
      return parseWeekly(await readPage(lang), lang)
    } catch {
      return []
    }
  })
  const source = new Map()
  for (const row of pages.flat())
    if (!source.has(row.repo.toLowerCase()))
      source.set(row.repo.toLowerCase(), row)
  const candidates = [...source.values()]
    .sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo))
    .slice(0, 30)
  const rows = [],
    names = new Set()
  let skipped = 0
  for (
    let start = 0;
    start < candidates.length && rows.length < 10;
    start += 4
  ) {
    const options = await pool(
      candidates.slice(start, start + 4),
      4,
      async (e) => {
        try {
          return await pick(
            e,
            old?.rows.find((x) => x.repo === e.repo),
          )
        } catch {
          skipped++
          return null
        }
      },
    )
    for (const item of options)
      if (item && !names.has(item.name)) {
        rows.push(item)
        names.add(item.name)
      }
  }
  if (!rows.length) throw Error('GitHub 暂不可用或未找到有效技能，请稍后重试。')
  return {
    rows: rows.slice(0, 10),
    stamp: Date.now(),
    pages: pages.filter((p) => p.length).length,
    skipped,
  }
}
const target = path.join(data, 'weekly-v1.json')
export function makeBoard(refresh = fetchBoard, file = target) {
  let cached,
    loading,
    last = 0,
    error = ''
  try {
    const v = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (v?.stamp && v.rows?.length) cached = v
  } catch {}
  function view() {
    return {
      ...cached,
      rows: cached?.rows || [],
      loading: !!loading,
      error,
      retryAt: last + 60000,
    }
  }
  function update(force = false) {
    if (loading) return loading
    if (
      Date.now() - last < 60000 ||
      (!force && cached && Date.now() - cached.stamp < 1800000)
    )
      return Promise.resolve(view())
    last = Date.now()
    loading = refresh(cached)
      .then((v) => {
        if (
          cached?.rows.length > v.rows.length &&
          v.rows.length < 10 &&
          Date.now() - cached.stamp < 7 * 86400000
        )
          throw Error('本次数据不完整，保留上次榜单。')
        const tmp = file + '.' + process.pid
        fs.writeFileSync(tmp, JSON.stringify(v))
        fs.renameSync(tmp, file)
        cached = v
        error = ''
      })
      .catch(() => {
        error = cached
          ? 'GitHub 数据暂不完整，正显示上次成功快照。'
          : '暂时无法读取 GitHub 周榜，请检查网络或 GitHub 访问额度。'
      })
      .finally(() => {
        loading = null
      })
    return loading.then(view)
  }
  return { view, update }
}
export const board = makeBoard()

export async function deploy(
  id,
  source = board,
  loadTree = tree,
  loadFile = fileAt,
  target = 'codex',
) {
  const list = source.view(),
    entry = list.rows.find((x) => x.id === id)
  if (!entry || Date.now() - list.stamp > 7 * 86400000)
    throw Error('榜单已更新或过期，请先刷新。')
  const { repo, ref, dir, name } = entry
  if (
    !repoPattern.test(repo) ||
    !shaPattern.test(ref) ||
    !safePath(dir) ||
    !slug.test(name) ||
    forbidden.test(name) ||
    name.length > 64 ||
    name !== dir.split('/').at(-1)
  )
    throw Error('来源信息无效')
  return deliver(
    target,
    name,
    async () => {
      const t = await loadTree(repo, ref)
      if (t.sha !== ref) throw Error('版本已经改变')
      const files = manifest(t, dir)
      if (
        files.length !== entry.files ||
        files.reduce((n, x) => n + x.size, 0) !== entry.size
      )
        throw Error('目录与榜单版本不一致')
      const parts = await pool(files, 5, (f) => loadFile(repo, ref, dir, f))
      const m = meta(parts[files.findIndex((x) => x.key === 'SKILL.md')])
      if (m.name !== name || m.original !== entry.original)
        throw Error('技能信息已变更')
      return files.map((f, i) => [f.key, parts[i]])
    },
    ref,
  )
}

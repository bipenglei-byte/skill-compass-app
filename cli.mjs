#!/usr/bin/env node
import { scan, search, record, prefs, db } from './core.mjs'
import { install, remove, status, toggle } from './install.mjs'
const [cmd = 'help', ...args] = process.argv.slice(2)
const q = args.join(' ')
function main() {
  if (cmd === 'install') return install()
  if (cmd === 'uninstall') return remove()
  if (cmd === 'disable' || cmd === 'enable') {
    toggle(cmd === 'enable')
    return status()
  }
  if (cmd === 'status') return status()
  const { items, warnings, changed } = scan(cmd === 'scan')
  const live = items.filter((x) => x.status === '本地收录')
  const short = (x) => ({
    id: x.id,
    name: x.name,
    title: x.title,
    source: x.source,
  })
  switch (cmd) {
    case 'scan':
      return { files: items.length, local: live.length, changed, warnings }
    case 'list':
      return Object.fromEntries(
        Object.entries(
          Object.groupBy(
            live.filter((x) => !q || x.group.includes(q)),
            (x) => x.group,
          ),
        ).map(([key, rows]) => [key, rows.map((x) => x.name)]),
      )
    case 'inspect': {
      const x = items.find((x) => x.id === q || x.name === q)
      if (!x) throw Error('未找到')
      return x
    }
    case 'diagnose':
      return {
        warnings,
        rows: items
          .filter((x) => x.copies > 1 || x.warning || x.error || x.backup)
          .map((x) => ({
            ...short(x),
            file: x.file,
            issue: x.error || x.warning || x.status,
          })),
      }
    case 'discover': {
      const seen = new Set(prefs().history.map((x) => x.id))
      return live
        .filter((x) => !seen.has(x.id) && x.name !== 'skill-compass')
        .slice(0, 12)
        .map(short)
    }
    case 'search': {
      if (!q) throw Error('请提供搜索词')
      const { mode, hits } = search(items, q)
      const results = hits.slice(0, mode === 'browse' ? 20 : 3).map((h) => {
        const x = items.find((x) => x.id === h.id)
        if (
          !process.env.COMPASS_NO_HISTORY &&
          mode !== 'clarify' &&
          h === hits[0]
        )
          record(x.id, '推荐')
        return {
          ...short(x),
          file: x.file,
          reason: h.reason,
          description: x.desc,
          limit: x.limit,
          warning: x.warning,
          sourceCount: x.copies,
        }
      })
      return { mode, results, notice: '仅检索本地资料，调用前核验当前可见性。' }
    }
    case 'verify': {
      const check = live.map((x) => ({
        pass: search(items, x.name).hits.some((h) => h.id === x.id),
      }))
      const integrity = db
        .prepare('PRAGMA integrity_check')
        .get().integrity_check
      if (check.some((t) => !t.pass) || integrity !== 'ok') process.exitCode = 1
      return {
        indexed: live.length,
        searchable: check.filter((x) => x.pass).length,
        integrity,
        ...status(),
      }
    }
    default:
      return 'skill-compass scan | search <任务> | list | discover | inspect <id> | diagnose | verify | status | install | enable | disable | uninstall'
  }
}
try {
  console.log(JSON.stringify(main(), null, 2))
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
}

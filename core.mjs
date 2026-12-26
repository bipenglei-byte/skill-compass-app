import { picks } from './weekly-picks.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { home, roots, sources } from './targets.mjs'
export { home, roots }
import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { parse } from 'yaml'
export const data = path.join(home, '.skill-compass')
fs.mkdirSync(data, { recursive: true })
function connection() {
  try {
    const c = new DatabaseSync(path.join(data, 'library.db'))
    try {
      c.exec(
        'PRAGMA busy_timeout=5000; BEGIN IMMEDIATE; PRAGMA user_version=1; ROLLBACK',
      )
    } catch (e) {
      c.close()
      throw e
    }
    return c
  } catch {
    return new DatabaseSync(':memory:')
  }
}
export const db = connection()
db.exec(
  'PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, stamp TEXT, body TEXT); CREATE TABLE IF NOT EXISTS fav(id TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS history(id TEXT, action TEXT, time INTEGER);',
)
const dictionary = new Map()
let group
for (const line of fs
  .readFileSync(new URL('./catalog.txt', import.meta.url), 'utf8')
  .trim()
  .split(/\r?\n/)) {
  if (line[0] === '#') {
    group = line.slice(1)
    continue
  }
  let [first, desc, keys = '', limit = ''] = line.split('|'),
    [name, title] = first.split(' ')
  dictionary.set(name, { title, desc, keys, limit, group })
}
for (const [name, title, desc] of Object.values(picks)) {
  const group =
    {
      'cinetic-studio': '视频动画',
      'presentation-structure': '演示文稿',
      'plugin-creator': '技能管理',
      'audit-reference-originality': '视觉设计',
      'animation-performance': '界面开发',
      'transitions-polish': '界面开发',
      'seo-audit': '内容运营',
    }[name] || '软件工程'
  if (!dictionary.has(name)) dictionary.set(name, { title, group, desc })
}
const hints = {
  视觉设计: '确定主题、视觉风格与输出尺寸',
  界面开发: '明确目标界面、交互方式和技术环境',
  视频动画: '给出镜头内容、时长及画面比例',
  软件工程: '结合项目约束和现有代码',
  学术研究: '给出研究主题、材料和引用要求',
  职业发展: '提供目标岗位与真实经历',
  办公效率: '提供源文件及期望的交付格式',
  演示文稿: '指定受众、页数和交付格式',
  产品思维: '说明当前目标、约束与已有材料',
  内容运营: '结合平台受众、选题和素材',
  技能管理: '说明需要扩展的能力及使用场景',
}
const normalize = (s) => s.toLowerCase().replace(/[\s$，。？！、,.!?]/g, '')
// Prefer the name. Descriptions can mention unrelated formats and tools.
const topics = [
  ['演示文稿', /pptx?|powerpoint|slide deck|presentation|幻灯|演示文稿|答辩/i],
  [
    '视频动画',
    /video|animation|storyboard|motion graphics|视频|动效|动画|分镜/i,
  ],
  [
    '学术研究',
    /citation|bibliograph|academic|literature review|research paper|scholar|论文|学术|文献|科研/i,
  ],
  ['职业发展', /resume|interview|job hunt|cover letter|简历|面试|求职/i],
  [
    '内容运营',
    /social media|copywriting|newsletter|xiaohongshu|小红书|营销|文案|公众号|社媒/i,
  ],
  [
    '界面开发',
    /frontend|front end|web design|website|react\b|figma|web app|网页|前端|界面设计/i,
  ],
  [
    '视觉设计',
    /image|illustration|poster|design|brand|logo|artwork|海报|品牌|绘画|视觉|插画|图像/i,
  ],
  [
    '办公效率',
    /docx|excel|xlsx|spreadsheet|word document|pdf|calendar|email|办公|表格|邮件|文档|日历/i,
  ],
  [
    '产品思维',
    /product management|roadmap|requirements|需求|产品规划|产品经理|原型/i,
  ],
  [
    '技能管理',
    /skill (manager|install|discover|creator)|管理技能|技能库|安装技能/i,
  ],
  [
    '软件工程',
    /git(hub)?\b|debug|python|code|docker|database|testing|unit test|deploy|编程|开发|测试|调试|数据库|部署/i,
  ],
]
function inferGroup(s) {
  return topics.find(([, re]) => re.test(s.replace(/[-_]+/g, ' ')))?.[0]
}
function localize(name, original) {
  const meta = dictionary.get(name.toLowerCase()) || {}
  const title = meta.title || name
  const group =
    meta.group || inferGroup(name) || inferGroup(original) || '其他工具'
  const zh = original.match(/[\u4e00-\u9fff][^。\n]{12,80}。/)?.[0]
  return {
    title,
    group,
    desc:
      meta.desc ||
      zh ||
      (meta.title
        ? (hints[group] || '提供背景信息') +
          '，用于' +
          title.replace(/^.* · /, '') +
          '。'
        : original.slice(0, 90)),
    keys: meta.keys || '',
    limit: meta.limit || '',
  }
}
const featured = [
  'reframe',
  'xhs-title-writer',
  'pptx',
  'brand-system-builder',
  'academic-search',
  'frontend-design',
  'imagegen',
  'architect',
  'poteto-mode',
  'xhs-prepublish-check',
  'docx',
  'interview-prep-generator',
]
function read(file, id, index) {
  const plugin = index === 2,
    backup = /[\\/]([^\\/]*[-_.])?(backup|bak)([._-][^\\/]*)?[\\/]/i.test(file)
  let warning = '',
    name = path.basename(path.dirname(file)),
    original = '',
    error = ''
  try {
    let content = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    const raw = content.match(
      /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/,
    )?.[1]
    if (!raw) throw Error('缺少 YAML 文件头')
    let fm
    try {
      fm = parse(raw, { maxAliasCount: 10, logLevel: 'error' })
    } catch (err) {
      const lines = raw
        .trim()
        .match(/^name:[ \t]*([\w-]+)\r?\ndescription:[ \t]*([a-zA-Z][^\r\n]+)$/)
      if (!lines || !lines[2].includes(': ')) throw err
      fm = { name: lines[1], description: lines[2] }
      warning = '非标准 YAML，已按单行兼容读取。调用前请核对宿主是否可见。'
    }
    if (
      typeof fm?.name !== 'string' ||
      !fm.name.trim() ||
      typeof fm.description !== 'string' ||
      !fm.description.trim()
    )
      throw Error('名称或描述缺失')
    name = fm.name.trim()
    original = fm.description.trim()
  } catch (e) {
    error = e.message.slice(0, 170)
  }
  const rank = featured.indexOf(name)
  return {
    id,
    file,
    name,
    original,
    warning,
    error,
    source: sources[index].label,
    target: sources[index].id,
    backup,
    plugin,
    rank: rank < 0 ? 999 : rank,
    ...localize(name, original),
  }
}
const ver =
  fs.statSync(new URL('./weekly-picks.mjs', import.meta.url)).mtimeMs +
  '-' +
  fs.statSync(new URL('./catalog.txt', import.meta.url)).mtimeMs +
  '-' +
  fs.statSync(new URL(import.meta.url)).mtimeMs
export function scan(force = false) {
  const warnings = [],
    out = [],
    changes = [],
    seen = new Set()
  const cached = new Map(
    db
      .prepare('SELECT * FROM files')
      .all()
      .map((r) => [r.id, r]),
  )
  function walk(dir, i) {
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch (e) {
      warnings.push(dir + ' ' + e.code)
      return
    }
    for (const entry of entries) {
      const file = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        if (
          file === path.join(roots[1], 'superpowers') &&
          fs.realpathSync.native(file) ===
            path.join(home, '.codex', 'superpowers', 'skills')
        ) {
          walk(file, i)
          continue
        }
        warnings.push('跳过链接 ' + file)
        continue
      }
      if (entry.isDirectory()) {
        if (!['node_modules', '.git'].includes(entry.name)) walk(file, i)
        continue
      }
      if (entry.name.toLowerCase() !== 'skill.md' || !entry.isFile()) continue
      const id = createHash('sha256').update(file).digest('hex').slice(0, 16)
      const info = fs.statSync(file, { throwIfNoEntry: false })
      if (!info) {
        warnings.push(file)
        continue
      }
      const stamp = ver + '-' + info.mtimeMs + '-' + info.size
      const c = cached.get(id)
      let row
      if (!force && c?.stamp === stamp) row = JSON.parse(c.body)
      else {
        row = read(file, id, i)
        changes.push([id, stamp, JSON.stringify(row)])
      }
      seen.add(id)
      out.push(row)
    }
  }
  roots.forEach((dir, i) => {
    try {
      if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory())
        walk(dir, i)
    } catch (e) {
      warnings.push(dir + ' ' + e.code)
    }
  })
  const gone = [...cached.keys()].filter((id) => !seen.has(id))
  if (changes.length || gone.length) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const save = db.prepare('INSERT OR REPLACE INTO files VALUES(?,?,?)')
      for (const r of changes) save.run(...r)
      for (const id of gone) db.prepare('DELETE FROM files WHERE id=?').run(id)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const counts = new Map()
  for (const row of out) counts.set(row.name, (counts.get(row.name) || 0) + 1)
  const active = new Set()
  out.sort(
    (a, b) =>
      Number(!['codex', 'shared', 'plugins'].includes(a.target)) -
        Number(!['codex', 'shared', 'plugins'].includes(b.target)) ||
      a.rank - b.rank ||
      Number(a.plugin) - Number(b.plugin) ||
      a.file.length - b.file.length,
  )
  for (const row of out) {
    row.copies = counts.get(row.name)
    row.status = row.error
      ? '解析异常'
      : row.backup
        ? '备份'
        : row.plugin
          ? '插件待核验'
          : active.has(row.name)
            ? '同名来源'
            : '本地收录'
    if (row.status === '本地收录') active.add(row.name)
  }
  return { items: out, warnings, changed: changes.length + gone.length }
}
export function prefs() {
  return {
    favorites: db
      .prepare('SELECT id FROM fav ORDER BY rowid DESC')
      .all()
      .map((r) => r.id),
    history: db
      .prepare('SELECT * FROM history ORDER BY time DESC LIMIT 100')
      .all(),
  }
}
export function record(id, action) {
  if (action === '收藏')
    db.prepare('INSERT OR IGNORE INTO fav VALUES(?)').run(id)
  else if (action === '取消收藏')
    db.prepare('DELETE FROM fav WHERE id=?').run(id)
  else if (['复制', '推荐', '打开详情'].includes(action)) {
    db.prepare('INSERT INTO history VALUES(?,?,?)').run(id, action, Date.now())
    db.exec(
      'DELETE FROM history WHERE rowid NOT IN (SELECT rowid FROM history ORDER BY time DESC LIMIT 100)',
    )
  } else throw Error('无效操作')
}
const groups = [
  ['演示文稿', /ppt|幻灯|演示文稿|答辩|论文汇报/],
  ['视频动画', /视频|动画|动效|分镜/],
  ['内容运营', /小红书|笔记|xhs/],
  ['视觉设计', /品牌|平面设计|视觉设计/],
  ['学术研究', /学术|论文|文献/],
  ['职业发展', /求职|简历|面试/],
  ['界面开发', /网页|前端|网站/],
  ['办公效率', /办公/],
  ['软件工程', /编程|开发工具/],
]
const signals = [
  [/简报|幻灯片制作/, 'ppt-master'],
  [/短视频|拍.*视频|视频制作/, 'higgsfield'],
  [/运镜|镜头运动/, 'higgsfield-camera'],
  [/整理.*(skill|技能)库|管理.*(技能|skill)/, 'skill-compass'],
  [/查找技能|安装.*技能/, 'skill-installer'],
  [/文献综述/, 'academic-research-skills-codex'],
  [/调试|排查.*(故障|错误)/, 'diagnose'],
  [/改写.*提示词|优化.*提示词/, 'sharpen'],
  [/视频.*分镜/, 'higgsfield-shotlist-director'],
  [/答辩.*(编辑|公式)|编辑.*答辩/, 'pptx'],
  [
    /想法.*(整理|梳理|专业|需求)|需求.*(重构|改写|梳理)|点子.*(需求|表述)/,
    'reframe',
  ],
  [/架构|模块划分/, 'architect'],
  [
    /(笔记|小红书).*(能发|能不能发|适合发|合适|发布前|检查|发出去)|发前.*看/,
    'xhs-prepublish-check',
  ],
  [/标题/, 'xhs-title-writer'],
  [/封面/, 'xhs-cover-lab'],
  [/发后|发布后|数据复盘/, 'xhs-postpublish-review'],
  [/(查|找|搜|检索).*(文献|论文)|文献.*检索/, 'academic-search'],
  [/论文.*(评审|审稿)|审阅.*论文/, 'academic-paper-reviewer'],
  [/答辩|可编辑.*(ppt|演示|幻灯)|修改.*ppt/, 'pptx'],
  [/品牌.*(视觉|设计|识别|系统)/, 'brand-system-builder'],
  [/视频.*(脚本|剧本)/, 'ai-script'],
  [/改.*简历|简历.*(改|优化)/, 'resume-tailor'],
  [/(画|生成|制作).*(图片|插画|图像|头像)/, 'imagegen'],
  [/海报/, 'poster-design'],
  [/设计.*(网页|前端|首页|网站)|网页.*设计/, 'frontend-design'],
  [/准备.*面试|模拟.*面试/, 'interview-prep-generator'],
]
export function search(items, input) {
  const q = normalize(input)
  if (!q) return { mode: 'list', hits: [] }
  const exact = items.filter(
    (x) => x.status === '本地收录' && x.name.toLowerCase() === q,
  )
  if (exact.length)
    return {
      mode: 'exact',
      hits: exact.map((x) => ({
        id: x.id,
        reason: '名称完全匹配',
        score: 999,
      })),
    }
  const category = groups.find(([, re]) => re.test(q))?.[0]
  const hits = []
  for (const x of items) {
    if (x.status !== '本地收录') continue
    if (
      /答辩|公式|精确|可编辑|组会/.test(q) &&
      /paper-slide-deck|baoyu-slide-deck/.test(x.name)
    )
      continue
    const title = normalize(x.title),
      n = x.name.toLowerCase()
    if (n === 'skill-compass' && !/技能库|skill库|技能指南针/.test(q)) continue
    let score = 0,
      reason = ''
    function boost(v, r) {
      if (v > score) {
        score = v
        reason = r
      }
    }
    if (
      q.includes(n) &&
      n.length >= 3 &&
      n !== 'ppt' &&
      n !== 'how' &&
      n !== 'why'
    )
      boost(89, '包含技能名 ' + x.name)
    if (q.length > 1 && n.includes(q)) boost(63, '名称包含 ' + q)
    if (q.includes(title)) boost(110, '匹配用途「' + x.title + '」')
    if (q.length > 1 && title.includes(q)) boost(70, '中文名称相关')
    for (const key of x.keys.split(' ').filter(Boolean))
      if (q.includes(key)) boost(94 + key.length, '匹配「' + key + '」')
    if (signals.some(([r, k]) => k === n && r.test(q)))
      boost(101, '适合' + x.title)
    if (x.group === category || q === x.group) boost(20, '同属' + x.group)
    if (q.length >= 2 && x.desc.toLowerCase().includes(q))
      boost(46, '用途包含「' + q + '」')
    if (q.length >= 2 && x.original.toLowerCase().includes(q))
      boost(30, '说明中包含搜索词，需核对适用条件')
    if (score) hits.push({ id: x.id, score, reason })
  }
  hits.sort((a, b) => b.score - a.score)
  let mode = !hits.length
    ? 'none'
    : hits[0].score < 60 || hits[0].score - (hits[1]?.score || 0) < 5
      ? 'clarify'
      : 'match'
  if (/哪款|怎么选|哪种|^ppt$|^制作ppt$/.test(q) && hits.length > 1)
    mode = 'clarify'
  if (/有哪些|比较|推荐几个|所有|工具列表/.test(q))
    mode = hits.length ? 'browse' : 'none'
  return { mode, hits }
}

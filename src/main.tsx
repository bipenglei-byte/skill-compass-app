import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  LayoutGrid,
  LibraryBig,
  Star,
  Clock3,
  Activity,
  Settings2,
  Palette,
  Clapperboard,
  GraduationCap,
  CodeXml,
  BriefcaseBusiness,
  Lightbulb,
  Presentation,
  PanelsTopLeft,
  NotebookPen,
  FileText,
  Search,
  Copy,
  Check,
  RefreshCw,
  Moon,
  Sun,
  ArrowRight,
  Plus,
  X,
  Menu,
  ChevronRight,
  ChevronDown,
  Table2,
  Feather,
  ScanLine,
  Image,
  Blocks,
  Box,
  Layers,
  Power,
  List,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import './style.css'
import { Deploy, type Target } from './Deploy'
import Weekly from './Weekly'
import { TrendingUp } from 'lucide-react'
type Item = {
  id: string
  name: string
  title: string
  group: string
  source: string
  status: string
  original: string
  desc: string
  limit: string
  file: string
  copies: number
  rank: number
  warning: string
  error: string
  keys: string
}
type Data = {
  autoSync: boolean
  syncStamp?: number
  targets: Target[]
  sharedAgents: string[]
  items: Item[]
  favorites: string[]
  history: { id: string; time: number; action: string }[]
  token: string
  enabled: boolean
  installed: boolean
  override: boolean
  warnings: string[]
  temporary: boolean
}
type Result = {
  mode: string
  hits: { id: string; reason: string; score: number }[]
}
const categories: Record<string, [LucideIcon, string]> = {
  产品思维: [Lightbulb, '#be651e'],
  视觉设计: [Palette, '#9551b8'],
  演示文稿: [Presentation, '#c45a28'],
  内容运营: [NotebookPen, '#c04b61'],
  学术研究: [GraduationCap, '#306eab'],
  界面开发: [PanelsTopLeft, '#157e76'],
  视频动画: [Clapperboard, '#5955bc'],
  办公效率: [FileText, '#4475aa'],
  职业发展: [BriefcaseBusiness, '#a86c28'],
  软件工程: [CodeXml, '#4861ad'],
  技能管理: [Blocks, '#1e7963'],
  其他工具: [Box, '#6c7472'],
}
const glyphs: Record<string, [LucideIcon, string]> = {
  reframe: [ScanLine, '#157365'],
  'xhs-title-writer': [Feather, '#c34e5c'],
  pptx: [Presentation, '#bf5a21'],
  'academic-search': [GraduationCap, '#376eb3'],
  'frontend-design': [PanelsTopLeft, '#19857d'],
  imagegen: [Image, '#aa5084'],
  architect: [Layers, '#5068a5'],
  'poteto-mode': [Compass, '#227768'],
}
const primary: Record<string, LucideIcon> = {
  探索: Compass,
  'GitHub 周榜': TrendingUp,
  全部技能: LibraryBig,
  我的收藏: Star,
  最近记录: Clock3,
  技能对比: Table2,
}
const secondary: Record<string, LucideIcon> = {
  技能诊断: Activity,
  设置: Settings2,
}
function Glyph({ item }: { item: Item }) {
  const [Icon, color] =
    glyphs[item.name] || categories[item.group] || categories.其他工具
  return (
    <span className="glyph" style={{ '--ink': color } as React.CSSProperties}>
      <Icon size={24} />
    </span>
  )
}
function Chart() {
  const lines = Array.from({ length: 27 }, (_, i) => {
    const k = i * 8
    return (
      <path
        key={i}
        d={
          'M' +
          (15 + k) +
          ' -20 C' +
          (165 + k) +
          ' 65 ' +
          (25 + k) +
          ' 87 ' +
          (133 + k) +
          ' 135 S' +
          (200 + k) +
          ' 252 ' +
          (275 + k) +
          ' 285'
        }
      />
    )
  })
  return (
    <svg className="chart" viewBox="0 0 500 280" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth=".7" opacity=".24">
        {lines}
        <g transform="translate(790 0) scale(-1 1)">{lines}</g>
      </g>
      <path
        d="M30 226 C80 186 135 270 215 195 S254 152 334 124"
        stroke="currentColor"
        opacity=".6"
        strokeWidth="1.5"
        strokeDasharray="4 7"
        fill="none"
      />
      <g transform="translate(344 139)" stroke="currentColor" fill="none">
        <circle r="97" opacity=".25" />
        <circle r="84" opacity=".65" />
        <circle r="76" opacity=".25" />
        <circle r="53" strokeDasharray="3 5" opacity=".45" />
        {Array.from({ length: 72 }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + 5 * i + ')'}
            d={i % 9 ? 'M0 -84V-80' : 'M0 -84V-73'}
            opacity=".65"
          />
        ))}
        <path d="M-111 0H111 M0 -110V110" opacity=".4" />
        <path d="M-54 54L54 -54 M-54 -54L54 54" opacity=".35" />
        <text
          y="-99"
          stroke="none"
          fill="currentColor"
          textAnchor="middle"
          fontSize="11"
          fontFamily="Georgia"
        >
          N
        </text>
        <g transform="rotate(31)" stroke="none">
          <path fill="#ed7943" d="M0 -73 17 0H-17Z" />
          <path fill="#c45427" d="M0 -73 17 0H0Z" />
          <path fill="#26695d" d="M0 73 17 0H-17Z" />
          <path fill="#16483f" d="M0 73 0 0H-17Z" />
          <circle r="6" fill="#fefbf1" />
          <circle r="3" fill="#174a41" />
        </g>
      </g>
    </svg>
  )
}
const examples: Record<string, string> = {
  reframe: '帮我把「整理旧照片」这个点子变成清晰的产品需求。',
  'xhs-title-writer': '给周末城市散步这篇笔记起五个标题。',
  pptx: '把这份材料整理成六页可编辑的项目汇报。',
  'brand-system-builder': '为独立书店制定一套品牌视觉规范。',
  'academic-search': '检索近三年有关城市绿地与幸福感的论文。',
  'frontend-design': '为个人作品集设计一个响应式首页。',
}
async function api(p: string, token = '', body?: unknown) {
  const r = await fetch(
    '/api/' + p,
    body
      ? {
          method: 'POST',
          headers: { 'X-Compass': token, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const v = await r.json()
  if (!r.ok) throw Error(v)
  return v
}
function App() {
  const [quick, quickMode] = useState(false)
  const [data, setData] = useState<Data>(),
    [page, setPage] = useState(
      location.hash === '#weekly' ? 'GitHub 周榜' : '探索',
    ),
    [query, setQuery] = useState(''),
    [result, setResult] = useState<Result>(),
    [detail, show] = useState<Item>(),
    [compare, setCompare] = useState<string[]>([]),
    [dark, setDark] = useState(localStorage.theme === 'dark'),
    [msg, notify] = useState(''),
    [menu, setMenu] = useState(false),
    [list, setList] = useState(false),
    [filter, setFilter] = useState('全部'),
    [count, setCount] = useState(18),
    [busy, setBusy] = useState(false),
    [closed, setClosed] = useState(false),
    [offset, more] = useState(0)
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    timer = useRef<number>(0)
  const say = (s: string) => {
    notify(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 2600)
  }
  const load = async () => {
    try {
      setData(await api('library'))
    } catch {
      say('连接中断，请重新启动技能指南针')
    }
  }
  const post = async (p: string, b: object, success = '') => {
    try {
      await api(p, data?.token, b)
      if (p === 'exit') {
        setClosed(true)
        return
      }
      await load()
      if (success) say(success)
    } catch (e) {
      say(String(e))
    }
  }
  useEffect(() => {
    load()
    const id = setInterval(() => {
      if (!document.hidden && !closed) load()
    }, 12000)
    return () => clearInterval(id)
  }, [closed])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(false)
        quickMode(false)
      }
      if (
        !dialog.current?.open &&
        ((e.key === '/' && document.activeElement !== input.current) ||
          (e.ctrlKey && e.key === 'k'))
      ) {
        e.preventDefault()
        if (e.ctrlKey) {
          go('探索')
          quickMode(true)
        } else if (!input.current) go('探索')
        setTimeout(() => input.current?.focus(), 20)
      }
    }
    function hashChange() {
      go(location.hash === '#weekly' ? 'GitHub 周榜' : '探索')
    }
    window.addEventListener('hashchange', hashChange)
    document.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', hashChange)
      document.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    if (detail) {
      dialog.current?.showModal()
      dialog.current?.scrollTo(0, 0)
    } else dialog.current?.close()
  }, [detail])
  useEffect(() => {
    setResult(undefined)
    if (!query.trim()) return
    let valid = true
    const t = setTimeout(
      () =>
        api('search?q=' + encodeURIComponent(query.trim()))
          .then((v) => {
            if (valid) setResult(v)
          })
          .catch(() => say('搜索暂时不可用')),
      110,
    )
    return () => {
      valid = false
      clearTimeout(t)
    }
  }, [query, data?.items.length])
  const items = data?.items || [],
    local = useMemo(() => items.filter((x) => x.status === '本地收录'), [items])
  const lookup = (id: string) => items.find((x) => x.id === id)
  const get = (ids: string[]) => ids.map(lookup).filter((x): x is Item => !!x)
  const go = (p: string) => {
    quickMode(false)
    setPage(p)
    window.history.replaceState(
      null,
      '',
      p === 'GitHub 周榜' ? '#weekly' : location.pathname,
    )
    setQuery('')
    setFilter('全部')
    setCount(18)
    setMenu(false)
    show(undefined)
    window.scrollTo(0, 0)
  }
  if (closed)
    return (
      <div className="loading">
        网页服务已停止，可以关闭此页面。对话入口仍可独立使用。
      </div>
    )
  if (!data)
    return (
      <div className="loading">
        {msg || '正在读取本地技能库…'}
        <button onClick={load}>重新连接</button>
      </div>
    )
  const deployProps = {
    targets: data.targets,
    sharedAgents: data.sharedAgents,
    token: data.token,
    reload: load,
  }
  const hist = data.history,
    seen = [...new Set(hist.map((x) => x.id))],
    favorites = data.favorites
  const starred = (x: Item) => favorites.includes(x.id)
  const log = (x: Item, action: string) => post('record', { id: x.id, action })
  const open = (x: Item) => {
    show(x)
    log(x, '打开详情')
  }
  const copy = async (x: Item, prompt = '') => {
    try {
      await navigator.clipboard.writeText('$' + x.name + ' ' + prompt)
      say('调用语句已复制，粘贴到 Codex 即可')
      await log(x, '复制')
    } catch {
      say('请在详情中手动选择并复制调用语句')
    }
  }
  const toggleCompare = (x: Item) => {
    if (compare.includes(x.id)) {
      setCompare(compare.filter((id) => id !== x.id))
      return
    }
    if (compare.length === 3) {
      say('最多同时比较三项')
      return
    }
    setCompare([...compare, x.id])
    say('已加入技能对比')
  }
  const refresh = async () => {
    setBusy(true)
    await post('refresh', {}, '已重新扫描本地目录')
    setBusy(false)
  }
  const home = page === '探索',
    searching = !!query.trim(),
    diagnostic = page === '技能诊断'
  const nav = (p: string, Icon: LucideIcon, n?: number) => (
    <button
      key={p}
      onClick={() => go(p)}
      className={'nav ' + (page === p ? 'selected' : '')}
    >
      <Icon size={18} />
      {p}
      {n !== undefined && <small>{n}</small>}
    </button>
  )
  const sources = [
    '全部',
    '同名来源',
    '备份',
    '插件待核验',
    '解析异常',
    '兼容读取',
  ]
  let rows = local,
    headline = page
  if (home) {
    headline = quick ? '常用入口' : '精选技能'
    rows = local.slice(0, quick ? 5 : 9)
  }
  if (page === '我的收藏') rows = get(favorites)
  if (page === '最近记录') rows = get(seen)
  if (page === '技能对比') rows = get(compare)
  if (categories[page]) rows = local.filter((x) => x.group === page)
  if (diagnostic)
    rows = items.filter((x) =>
      filter === '全部'
        ? x.status !== '本地收录' || x.copies > 1 || x.error || x.warning
        : filter === '同名来源'
          ? x.copies > 1
          : filter === '兼容读取'
            ? x.warning
            : x.status === filter,
    )
  if (page === '全部技能' && filter !== '全部')
    rows = local.filter((x) => x.group === filter)
  if (searching) {
    headline = '搜索结果'
    if (diagnostic)
      rows = rows.filter((x) =>
        (x.name + x.file + x.title).toLowerCase().includes(query.toLowerCase()),
      )
    else {
      const hits = get(result?.hits.map((h) => h.id) || [])
      rows = home ? hits : hits.filter((x) => rows.includes(x))
    }
  }
  const canSearch = !['技能对比', '设置', 'GitHub 周榜'].includes(page)
  const card = (x: Item, i: number) => {
    const fav = starred(x),
      h = hist.find((r) => r.id === x.id),
      ok = x.status === '本地收录',
      picked = compare.includes(x.id)
    return (
      <article key={x.id} className="card" onClick={() => open(x)}>
        <div className="row top">
          <Glyph item={x} />
          <div className="grow">
            <button
              className="title"
              onClick={(e) => {
                e.stopPropagation()
                open(x)
              }}
            >
              {x.title}
            </button>
            <div className="slug">{x.name}</div>
          </div>
          <button
            aria-label={fav ? '取消收藏' : '收藏'}
            title={fav ? '取消收藏' : '收藏'}
            className={'icon star ' + (fav ? 'gold' : '')}
            onClick={(e) => {
              e.stopPropagation()
              log(x, fav ? '取消收藏' : '收藏')
            }}
          >
            <Star size={18} fill={fav ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p className="desc">{x.error || x.desc}</p>
        {page === '最近记录' && h && (
          <small>
            {h.action} · {new Date(h.time).toLocaleString('zh-CN')}
          </small>
        )}
        {diagnostic && <small className="filepath">{x.file}</small>}
        {searching && !diagnostic && (
          <small className="reason">
            {i === 0 && ['match', 'exact'].includes(result?.mode || '')
              ? '首选 · '
              : ''}
            {result?.hits.find((r) => r.id === x.id)?.reason}
          </small>
        )}
        <div className="row foot">
          <span className="pill">{!ok ? x.status : x.group}</span>
          {diagnostic && <small>{x.warning ? '兼容读取' : x.source}</small>}
          <span className="grow" />
          {ok && (
            <>
              <button
                className={'icon add ' + (picked ? 'accent' : '')}
                title={picked ? '移出对比' : '加入对比'}
                aria-label={picked ? '移出对比' : '加入对比'}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleCompare(x)
                }}
              >
                {picked ? <Check size={16} /> : <Plus size={16} />}
              </button>
              <button
                className="copy"
                onClick={(e) => {
                  e.stopPropagation()
                  copy(x)
                }}
              >
                <Copy size={14} />
                复制调用
              </button>
            </>
          )}
        </div>
      </article>
    )
  }
  const unseen = local.filter((x) => !seen.includes(x.id) && x.rank === 999)
  const picks = unseen.slice(offset, offset + 3)
  const shortcuts = ['整理产品需求', '小红书标题', '制作 PPT', '学术文献检索']
  const setQ = (q: string) => {
    setQuery(q)
    setCount(18)
  }
  return (
    <>
      {menu && <div className="shade" onClick={() => setMenu(false)} />}
      <aside className={menu ? 'visible' : ''}>
        <button className="brand" onClick={() => go('探索')}>
          <span className="mark">
            <Compass size={27} strokeWidth={1.65} />
          </span>
          <b>Skill Compass</b>
        </button>
        <div className="navscroll">
          {Object.entries(primary).map(([p, I]) =>
            nav(
              p,
              I,
              p === '全部技能'
                ? local.length
                : p === '我的收藏'
                  ? favorites.length
                  : p === '技能对比' && compare.length
                    ? compare.length
                    : undefined,
            ),
          )}
          <h4>工作场景</h4>
          {Object.entries(categories).map(([p, [I]]) =>
            local.some((x) => x.group === p) ? nav(p, I) : null,
          )}
        </div>
        <div className="bottom">
          {Object.entries(secondary).map(([p, I]) => nav(p, I))}
        </div>
      </aside>
      <main>
        <header>
          <button
            className="icon mobile"
            aria-label="菜单"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <div className="crumb">
            技能库 <ChevronRight size={14} />
            <b>{page}</b>
          </div>
          <div className="grow" />
          <button
            className="shortcut"
            title="快捷检索"
            onClick={() => {
              go('探索')
              quickMode(true)
              setTimeout(() => input.current?.focus(), 20)
            }}
          >
            <Search size={14} />
            Ctrl K
          </button>
          <button className="status" onClick={() => go('设置')}>
            <i className={data.enabled ? 'live' : ''} />
            {data.enabled ? '自动推荐已开启' : '自动推荐未开启'}
          </button>
          {page !== 'GitHub 周榜' && (
            <button className="refresh" onClick={refresh} disabled={busy}>
              <RefreshCw size={15} className={busy ? 'spin' : ''} />
              刷新
            </button>
          )}
          <button
            className="icon"
            aria-label="切换主题"
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>
        <div className={quick ? 'content palette' : 'content'}>
          {quick && (
            <div className="row">
              <h2>快捷检索</h2>
              <div className="grow" />
              <button onClick={() => quickMode(false)}>
                退出 <kbd>Esc</kbd>
              </button>
            </div>
          )}
          {data.temporary && (
            <p className="notice">
              数据库不可写，当前修改仅在本次运行期间保留。
            </p>
          )}
          {canSearch && (
            <section className={home ? 'hero' : 'compact'}>
              {home && !quick && <Chart />}
              <div className="front">
                {quick ? null : home ? (
                  <>
                    <h1>
                      今天想完成什么<span>？</span>
                    </h1>
                    <p>
                      {local.length
                        ? '用自己的话描述任务，从 ' +
                          local.length +
                          ' 个本地技能中找到合适的工具。'
                        : '先去 GitHub 周榜选择一个技能，或在设置中安装指南针对话入口。'}
                    </p>
                  </>
                ) : (
                  <h1>{page}</h1>
                )}
                <div className="search">
                  <Search size={21} />
                  <input
                    ref={input}
                    aria-label="搜索技能"
                    value={query}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setQ('')
                      if (e.key === 'Enter' && rows[0] && searching && result)
                        open(rows[0])
                    }}
                    placeholder={
                      home
                        ? '搜索技能名称、关键词，或直接描述需求…'
                        : '在' + page + '中搜索…'
                    }
                  />
                  {query ? (
                    <button
                      className="icon"
                      aria-label="清空"
                      onClick={() => setQ('')}
                    >
                      <X size={18} />
                    </button>
                  ) : (
                    <kbd>/</kbd>
                  )}
                </div>
                {home && !quick && (
                  <div className="quick">
                    <button
                      className="weekLink"
                      onClick={() => go('GitHub 周榜')}
                    >
                      <TrendingUp size={14} />
                      GitHub 周榜
                    </button>
                    <span>试试</span>
                    {shortcuts.map((q) => (
                      <button key={q} onClick={() => setQ(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
          {page === 'GitHub 周榜' ? (
            <Weekly {...deployProps} autoSync={data.autoSync} />
          ) : page === '设置' ? (
            <section>
              <h1>设置</h1>
              <div className="panel">
                <h3>Codex 个人入口</h3>
                <p>
                  {data.installed
                    ? '已安装 $skill-compass。可在 Codex 新对话里点名，也可以让它按需推荐。'
                    : '入口未安装。双击「安装对话入口」启用。'}
                </p>
                <label>
                  <input
                    type="checkbox"
                    disabled={!data.installed}
                    checked={data.enabled}
                    onChange={() =>
                      post(
                        'toggle',
                        { on: !data.enabled },
                        '已更新个人指令，请在新会话中验证',
                      )
                    }
                  />
                  所有项目按需推荐
                </label>
                <p>
                  仅更新个人 AGENTS.md
                  中的指南针规则。项目指令和会话环境可能影响触发。关闭后仍可点名使用。
                </p>
                {data.override && (
                  <p className="notice">
                    检测到 AGENTS.override.md，个人规则可能被覆盖。
                  </p>
                )}
                <Deploy {...deployProps} />
                <h3>自动整理与同步</h3>
                <p>
                  启动时扫描本机，目录变化时自动分类，每分钟检查新增目录。同名技能合并显示，保留原文件。
                </p>
                <p>
                  {data.autoSync
                    ? '服务运行时每 30 分钟同步 GitHub 周榜。'
                    : '已关闭后台周榜同步。'}
                  {data.syncStamp
                    ? '上次同步 ' +
                      new Date(data.syncStamp).toLocaleString('zh-CN') +
                      '。'
                    : '暂无成功快照。'}
                  只获取公开榜单，不上传本地技能，也不会自动安装。
                </p>
                <h3>外观与隐私</h3>
                <label>
                  <input
                    type="checkbox"
                    checked={dark}
                    onChange={() => setDark(!dark)}
                  />
                  深色模式
                </label>
                <p>
                  技能索引、收藏和最近 100
                  条操作保存在本机。仅记录推荐、查看和复制，不保存完整任务，不将复制视为执行。
                </p>
                <button
                  className="btn"
                  onClick={() =>
                    confirm('清空最近记录？') && post('clear', {}, '已清空记录')
                  }
                >
                  <Trash2 size={16} />
                  清空记录
                </button>
                <h3>本地服务</h3>
                <p>只监听本机。停止服务不会移除对话入口。</p>
                <button className="btn" onClick={() => post('exit', {})}>
                  <Power size={16} />
                  停止网页服务
                </button>
              </div>
            </section>
          ) : page === '技能对比' ? (
            <section>
              <h1>技能对比</h1>
              <p>选取 2 至 3 个技能，比较用途与使用条件。</p>
              <div className="grid">
                {rows.map((x) => (
                  <div key={x.id} className="panel">
                    <div className="row">
                      <Glyph item={x} />
                      <b>{x.title}</b>
                      <button className="icon" onClick={() => toggleCompare(x)}>
                        <X size={16} />
                      </button>
                    </div>
                    <h4>适合做什么</h4>
                    <p>{x.desc}</p>
                    <h4>使用条件</h4>
                    <p>
                      {x.limit ||
                        x.warning ||
                        '请核对下方原始说明和会话可用性。'}
                    </p>
                    <h4>来源</h4>
                    {x.source} · {x.name}
                    <p className="original">{x.original}</p>
                    <button className="btn" onClick={() => copy(x)}>
                      <Copy size={15} />
                      复制调用
                    </button>
                  </div>
                ))}
                {rows.length < 3 && (
                  <button
                    className="panel empty"
                    onClick={() => go('全部技能')}
                  >
                    <Plus />
                    点击技能卡片的 ＋ 加入对比
                  </button>
                )}
              </div>
            </section>
          ) : (
            <>
              {diagnostic && (
                <>
                  <p>
                    共 {items.length}{' '}
                    份记录，默认只推荐去重后的本地技能。插件缓存不代表已启用。
                  </p>
                  {data.warnings.map((w) => (
                    <p className="filepath" key={w}>
                      {w}
                    </p>
                  ))}
                </>
              )}
              <div className="sectionHead">
                <h2>
                  {home ? headline : searching ? '搜索结果' : '技能列表'}
                  {(!home || searching) && <small>{rows.length}</small>}
                </h2>
                <div className="grow" />
                {(page === '全部技能' || diagnostic) && (
                  <select
                    aria-label="筛选"
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value)
                      setCount(18)
                    }}
                  >
                    {(diagnostic
                      ? sources
                      : ['全部', ...Object.keys(categories)]
                    ).map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                )}
                {home && !quick && !searching && (
                  <button className="all" onClick={() => go('全部技能')}>
                    查看全部 <ArrowRight size={15} />
                  </button>
                )}
                <div
                  className="layouts"
                  style={{ display: quick ? 'none' : 'flex' }}
                >
                  <button
                    aria-label="网格"
                    className={!list ? 'chosen' : ''}
                    onClick={() => setList(false)}
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    aria-label="列表"
                    className={list ? 'chosen' : ''}
                    onClick={() => setList(true)}
                  >
                    <List size={17} />
                  </button>
                </div>
              </div>
              {searching && result?.mode === 'clarify' && rows.length > 0 && (
                <p className="notice">
                  有多种可能。补充想交付的内容，或将候选加入对比。
                </p>
              )}
              {!rows.length && (
                <div className="panel empty">
                  {!local.length && (home || page === '全部技能')
                    ? '尚未发现本地技能，请选择部署目标，安装后会自动收录。'
                    : searching
                      ? !result && !diagnostic
                        ? '正在搜索…'
                        : '没有合适的结果，换个关键词试试。'
                      : page === '我的收藏'
                        ? '点击技能卡上的星标，就能在这里找到它。'
                        : '暂无记录'}
                  {!local.length ? (
                    <button className="btn" onClick={() => go('GitHub 周榜')}>
                      浏览 GitHub 周榜
                    </button>
                  ) : (
                    <button className="btn" onClick={() => go('全部技能')}>
                      浏览全部技能
                    </button>
                  )}
                </div>
              )}
              <div className={'grid ' + (list || quick ? 'list' : '')}>
                {rows.slice(0, count).map(card)}
              </div>
              {rows.length > count && (
                <button
                  className="btn more"
                  onClick={() => setCount(count + 30)}
                >
                  加载更多 <ChevronDown size={15} />
                </button>
              )}
              {home && !quick && !searching && picks.length > 0 && (
                <>
                  <div className="sectionHead">
                    <h2>探索更多技能</h2>
                    <span className="grow" />
                    <button
                      className="all"
                      onClick={() =>
                        more(offset + 3 >= unseen.length ? 0 : offset + 3)
                      }
                    >
                      <RefreshCw size={15} />
                      换一组
                    </button>
                  </div>
                  <div className="grid">{picks.map(card)}</div>
                </>
              )}
            </>
          )}
        </div>
      </main>
      <dialog
        ref={dialog}
        onClose={() => show(undefined)}
        onClick={(e) => {
          if (e.target === dialog.current) show(undefined)
        }}
      >
        {detail && (
          <div className="inside">
            <div className="row">
              <Glyph item={detail} />
              <div className="grow">
                <h2>{detail.title}</h2>
                <div className="slug">{detail.name}</div>
              </div>
              <button
                className="icon"
                aria-label="关闭详情"
                onClick={() => show(undefined)}
              >
                <X />
              </button>
            </div>
            <p>{detail.desc}</p>
            <span className="pill">{detail.group}</span>{' '}
            <span className="pill">{detail.status}</span>
            <h3>使用条件</h3>
            <p>
              {detail.limit ||
                detail.error ||
                '核对原始说明及所需环境。是否可用取决于当前会话。'}
            </p>
            {detail.warning && <p className="notice">{detail.warning}</p>}
            {detail.status === '本地收录' && (
              <>
                <h3>调用示例</h3>
                {[
                  examples[detail.name] ||
                    '结合我提供的材料，帮我完成' + detail.title + '。',
                  '先说明' + detail.title + '还缺哪些输入，暂不执行。',
                  '请检查现有的' + detail.title + '方案，列出三项改进建议。',
                ].map((p) => (
                  <button
                    className="example"
                    key={p}
                    onClick={() => copy(detail, p)}
                  >
                    <span>
                      ${detail.name} {p}
                    </span>
                    <Copy size={16} />
                  </button>
                ))}
              </>
            )}
            {detail.status === '本地收录' && (
              <Deploy
                key={detail.id}
                {...deployProps}
                item={detail.name === 'skill-compass' ? undefined : detail}
              />
            )}
            <h3>原始说明</h3>
            <p className="original">{detail.original}</p>
            <h3>来源 · {detail.copies} 份</h3>
            {items
              .filter((r) => r.name === detail.name)
              .map((x) => (
                <p className="filepath" key={x.id}>
                  {x.status} · {x.file}
                </p>
              ))}
          </div>
        )}
        {detail && msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </dialog>
      {!detail && msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

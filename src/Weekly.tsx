import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  LoaderCircle,
  RefreshCw,
  Star,
} from 'lucide-react'
import './weekly.css'

type Entry = {
  id: string
  repo: string
  name: string
  title: string
  desc: string
  original: string
  ref: string
  dir: string
  stars: number
  files: number
  size: number
  lang: string
}
type Chart = {
  rows: Entry[]
  stamp?: number
  loading: boolean
  error: string
  retryAt: number
  skipped?: number
}
import { useDestination, type DeploymentProps } from './Deploy'
async function request(token: string, route: string, body?: object) {
  const response = await fetch(
    '/api/weekly' + route,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Compass': token },
          body: JSON.stringify(body),
        }
      : {},
  )
  const value = await response.json()
  if (!response.ok) throw new Error(String(value))
  return value
}
export default function Weekly(props: DeploymentProps & { autoSync: boolean }) {
  const { token, reload } = props
  const destination = useDestination(props, 'weekly')
  const [board, setBoard] = useState<Chart>({
    rows: [],
    loading: true,
    error: '',
    retryAt: 0,
  })
  const [error, setError] = useState(''),
    [now, setNow] = useState(Date.now),
    [busy, installing] = useState(''),
    [outcome, report] = useState({ id: '', text: '', ok: false })
  const running = useRef(false)
  const sync = async (force = false) => {
    if (running.current) return
    running.current = true
    try {
      const b = await request(token, '/update', {
        action: force ? 'force' : 'check',
      })
      setBoard(b)
      setError('')
    } catch {
      setError('连接失败，请检查本地服务并刷新。')
    } finally {
      running.current = false
    }
  }
  useEffect(() => {
    void sync()
    const tick = setInterval(() => {
      if (!document.hidden) setNow(Date.now())
    }, 1000)
    const revisit = () => {
      if (!document.hidden) {
        setNow(Date.now())
        void sync()
      }
    }
    document.addEventListener('visibilitychange', revisit)
    const auto = setInterval(revisit, 60000)
    return () => {
      clearInterval(tick)
      clearInterval(auto)
      document.removeEventListener('visibilitychange', revisit)
    }
  }, [token])
  useEffect(() => {
    if (!board.loading || error) return
    const timer = setInterval(async () => {
      try {
        const b = await request(token, '')
        setBoard(b)
      } catch {
        setError('刷新中断，请稍后重试。')
      }
    }, 1200)
    return () => clearInterval(timer)
  }, [board.loading, error, token])
  const install = async (x: Entry) => {
    if (busy) return
    installing(x.id)
    report({ id: '', text: '', ok: false })
    try {
      const text = await destination.send(x.id, x.name)
      report({ id: x.id, text, ok: true })
    } catch (e) {
      report({
        id: x.id,
        text: e instanceof Error ? e.message : '下载失败，请重试。',
        ok: false,
      })
      await reload()
    } finally {
      installing('')
    }
  }
  const cooldown = Math.max(0, Math.ceil((board.retryAt - now) / 1000))
  const fetching = board.loading && !error,
    stale = !!board.stamp && now - board.stamp > 7 * 86400000
  const warning =
    error || board.error || (stale ? '快照已超过七天，请刷新后再安装。' : '')
  return (
    <section className="weekly">
      <div className="wk-head">
        <div>
          <h1>
            GitHub 技能周榜 <span>TOP 10</span>
          </h1>
          <p>按仓库本周新增 Star 排序，每个仓库推荐一个技能。</p>
        </div>
        <button
          className="btn"
          onClick={() => sync(true)}
          disabled={fetching || (!error && cooldown > 0)}
        >
          <RefreshCw size={15} className={fetching ? 'spin' : ''} />
          {fetching
            ? '正在更新'
            : cooldown && !error
              ? cooldown + ' 秒后可刷新'
              : '刷新周榜'}
        </button>
      </div>
      <div className="wk-info">
        <span>
          <i className={warning ? 'offline' : ''} />
          {board.stamp
            ? '更新于 ' +
              new Date(board.stamp).toLocaleString('zh-CN', { hour12: false })
            : fetching
              ? '正在获取 GitHub Trending'
              : '没有可用快照'}
        </span>
        <details>
          <summary>
            排名与安装说明 <ChevronDown size={14} />
          </summary>
          <p>
            汇总{' '}
            <a
              target="_blank"
              rel="noreferrer"
              href="https://github.com/trending?since=weekly"
            >
              GitHub Trending 周榜
            </a>{' '}
            和 Python、TypeScript、JavaScript、Shell、HTML、Markdown、Go、Rust
            语言周榜。筛选与技能相关、能读取技能说明的仓库，每个仓库选一个可独立下载的目录。星标属于仓库，不能代表单个技能的安装量。榜单不覆盖
            GitHub 全站。
          </p>
          <p>
            {props.autoSync ? '服务运行时' : '打开本页后'}每 30
            分钟自动更新，手动刷新间隔一分钟。部分源不可用时可能漏项。每次只安装选中版本的技能目录，不执行其中的脚本，不自动装依赖。部分技能需另配应用或服务。
          </p>
        </details>
      </div>
      {destination.picker(!!busy, () =>
        report({ id: '', text: '', ok: false }),
      )}
      {!warning && board.stamp && !!board.skipped && (
        <p className="wk-warn">
          有 {board.skipped} 个候选仓库暂时无法读取，已按可用数据排列。
        </p>
      )}
      {warning && (
        <p role="status" className="wk-warn">
          {warning}
        </p>
      )}
      {!board.rows.length && fetching && (
        <div className="wk-loading">
          <LoaderCircle className="spin" size={22} />
          正在读取周榜并核对 SKILL.md…
        </div>
      )}
      {board.rows.length > 0 && (
        <>
          <div className="wk-note">
            第三方技能可能包含脚本。请先查看来源，只安装你信任的技能。已有同名技能会保留。
          </div>
          <div className="wk-list">
            {board.rows.map((x, i) => {
              const installed = destination.has(x.name),
                pending = busy === x.id
              const url =
                'https://github.com/' + x.repo + '/tree/' + x.ref + '/' + x.dir
              return (
                <article className="wk-card" key={x.id}>
                  <div className={'wk-rank pos' + i}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div className="wk-copy">
                    <div className="wk-title">
                      <h2>{x.title}</h2>
                      {x.title !== x.name && <code>{x.name}</code>}
                    </div>
                    <p>{x.desc}</p>
                    <div className="wk-meta">
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        title="在 GitHub 核对技能目录"
                      >
                        {x.repo}
                        <ArrowUpRight size={13} />
                      </a>
                      <details>
                        <summary>
                          原始介绍 <ChevronDown size={13} />
                        </summary>
                        <p>{x.original}</p>
                        <div>
                          {x.dir} · {x.files} 个文件 ·{' '}
                          {Math.ceil(x.size / 1024)} KB · {x.ref.slice(0, 8)}
                        </div>
                        <a
                          href={
                            'https://github.com/trending' +
                            (x.lang ? '/' + x.lang : '') +
                            '?since=weekly'
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          查看来源周榜 <ArrowUpRight size={13} />
                        </a>
                      </details>
                    </div>
                  </div>
                  <div className="wk-pop">
                    <span>
                      <Star size={15} fill="currentColor" />+
                      {x.stars.toLocaleString('en-US')}
                    </span>
                    <small>本周新增</small>
                  </div>
                  <button
                    className={'wk-install ' + (installed ? 'done' : '')}
                    title={
                      installed
                        ? '本地存在同名技能，未比对版本'
                        : destination.zip
                          ? '下载技能压缩包'
                          : '安装 ' + x.name + ' 到 ' + destination.label
                    }
                    onClick={() => install(x)}
                    disabled={!!busy || installed || stale}
                  >
                    {pending ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : installed ? (
                      <Check size={16} />
                    ) : (
                      <Download size={16} />
                    )}
                    {pending
                      ? '下载中…'
                      : installed
                        ? '已有同名技能'
                        : destination.zip
                          ? '下载 ZIP'
                          : destination.label.length <= 7
                            ? '安装到 ' + destination.label
                            : '安装技能'}
                  </button>
                  {outcome.id === x.id && (
                    <p
                      role="status"
                      className={outcome.ok ? 'wk-success' : 'wk-warn'}
                    >
                      {outcome.text}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

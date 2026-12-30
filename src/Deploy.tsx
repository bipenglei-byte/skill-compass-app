import { useState } from 'react'
import { Download } from 'lucide-react'
import './deploy.css'

export type Target = { id: string; label: string; dir: string; names: string[] }
export type DeploymentProps = {
  token: string
  targets: Target[]
  sharedAgents: string[]
  reload: () => Promise<void>
}
export function useDestination(
  props: DeploymentProps,
  kind: 'weekly' | 'local' | 'compass',
) {
  const key = 'compass-target-' + kind
  const [chosen, set] = useState(
    () =>
      localStorage.getItem(key) ||
      (kind === 'weekly' ? 'codex' : 'claude-code'),
  )
  const shared = props.targets.find((t) => t.id === 'shared')!
  const choices = [
    ...props.targets.flatMap((t) =>
      t.id === 'workbuddy' && kind !== 'compass'
        ? [
            t,
            {
              id: 'workbuddy-zip',
              label: 'WorkBuddy · ZIP 导入',
              dir: '',
              names: [],
            },
          ]
        : [t],
    ),
    ...props.sharedAgents.map((label) => ({
      ...shared,
      id: 'shared/' + label,
      label,
    })),
  ]
  if (kind !== 'compass')
    choices.push({ id: 'zip', label: '下载 ZIP', dir: '', names: [] })
  const current = choices.find((t) => t.id === chosen) || choices[0]
  const common = current.id.startsWith('shared')
  const workbuddyZip = current.id === 'workbuddy-zip'
  const target = common ? 'shared' : workbuddyZip ? 'zip' : current.id
  const zip = target === 'zip'
  const label = common ? '共享目录' : current.label
  function picker(disabled: boolean, reset: () => void) {
    return (
      <div className="destination">
        <label>
          部署目标
          <select
            aria-label="部署目标"
            value={current.id}
            disabled={disabled}
            onChange={(e) => {
              set(e.target.value)
              localStorage.setItem(key, e.target.value)
              reset()
            }}
          >
            {choices.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
                {t.id.startsWith('shared/') ? ' · 共享目录' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="destination-path">
          {workbuddyZip ? (
            '下载后在 WorkBuddy 中打开「技能 → 添加技能 → 上传技能」，选择 ZIP 文件。请先检查内容和权限。'
          ) : zip ? (
            '在另一台设备解压到技能目录，或导入支持技能 ZIP 的客户端。分享前请检查文件和使用许可。'
          ) : (
            <>
              <code>{current.dir}</code>
              <small>
                {target === 'deepseek'
                  ? '适用于本机 DeepSeek Harness。普通网页聊天无法读取这里的技能。'
                  : target === 'workbuddy'
                    ? '写入 WorkBuddy 个人技能目录。请在「技能 → 已安装」中确认启用。'
                    : common
                      ? '共用此目录的 Agent 都可能读取该技能。'
                      : '仅写入本机目录，无需预装客户端。'}{' '}
                识别与运行取决于客户端版本、权限和依赖。
              </small>
            </>
          )}
        </div>
      </div>
    )
  }
  async function send(id: string, name: string) {
    const response = await fetch('/api/' + kind + '/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Compass': props.token },
      body: JSON.stringify({ id, target }),
    })
    if (!response.ok) throw Error(String(await response.json()))
    if (zip) {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(await response.blob())
      a.download = name + '.zip'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      return (
        '已生成 ' +
        name +
        '.zip。' +
        (workbuddyZip ? '请在 WorkBuddy 的「添加技能 → 上传技能」中导入。' : '')
      )
    }
    await props.reload()
    if (target === 'workbuddy')
      return '已安装到 WorkBuddy 个人技能目录，请在「技能 → 已安装」中确认启用。'
    if (target === 'deepseek')
      return '已安装到 DeepSeek Harness 个人技能目录，请在新会话中确认可用。'
    return '已安装到 ' + label + '，请在目标 Agent 中刷新技能或新开对话。'
  }
  return {
    picker,
    send,
    label,
    zip,
    has: (name: string) => current.names.includes(name.toLowerCase()),
  }
}

export function Deploy(
  props: DeploymentProps & { item?: { id: string; name: string } },
) {
  const { item } = props
  const { picker, send, has, zip } = useDestination(
    props,
    item ? 'local' : 'compass',
  )
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const name = item?.name || 'skill-compass'
  async function run() {
    setBusy(true)
    try {
      setResult(await send(item?.id || '', name))
    } catch (e) {
      setResult(e instanceof Error ? e.message : '请检查本地服务。')
      await props.reload()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="deploy">
      <h3>{item ? '部署此技能' : '部署技能指南针对话入口'}</h3>
      {item ? (
        <p>将此目录中的文件一起复制。请先确认来源可信，且不含隐私数据。</p>
      ) : (
        <p>
          在本机为 Agent 添加 skill-compass，需能运行
          Node.js。入口引用当前应用目录，不改写个人规则。
          <a
            href="https://github.com/bipenglei-byte/skill-compass-app/releases/latest"
            target="_blank"
            rel="noreferrer"
          >
            下载完整应用
          </a>
        </p>
      )}
      {picker(busy, () => setResult(''))}
      <button
        className="btn deploy-action"
        disabled={busy || has(name)}
        onClick={run}
      >
        <Download size={15} />
        {busy
          ? '正在处理…'
          : has(name)
            ? '已有同名技能'
            : zip
              ? '下载 ZIP'
              : item
                ? '部署技能'
                : '安装入口'}
      </button>
      {result && <p role="status">{result}</p>}
    </div>
  )
}

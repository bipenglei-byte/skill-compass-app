import { homedir } from 'node:os'
import path from 'node:path'

export const home = path.resolve(process.env.COMPASS_HOME || homedir())
const definitions = [
  ['codex', 'Codex', '.codex'],
  ['shared', '共享目录', '.agents'],
  ['claude-code', 'Claude Code', '.claude'],
  ['deepseek', 'DeepSeek Harness', '.dsh', 'DSH_HOME'],
  ['workbuddy', 'WorkBuddy', '.workbuddy'],
  ['cursor', 'Cursor', '.cursor'],
  ['github-copilot', 'GitHub Copilot', '.copilot'],
  ['gemini-cli', 'Gemini CLI', '.gemini'],
  ['antigravity', 'Google Antigravity', '.gemini/config'],
  ['opencode', 'OpenCode', '.config/opencode'],
  ['openclaw', 'OpenClaw', '.openclaw'],
  ['hermes-agent', 'Hermes Agent', '.hermes', 'HERMES_HOME'],
  ['cline', 'Cline', '.cline'],
  ['kiro', 'Kiro', '.kiro'],
  ['qwen-code', 'Qwen Code', '.qwen'],
  ['codebuddy', 'CodeBuddy', '.codebuddy'],
  ['trae', 'TRAE', '.trae'],
  ['trae-cn', 'TRAE 国内版', '.trae-cn'],
  ['continue', 'Continue', '.continue'],
  ['lingma', '通义灵码', '.lingma'],
]
export const targets = definitions.map(([id, label, folder, envKey]) => {
  const custom = envKey && !process.env.COMPASS_HOME && process.env[envKey]
  const base =
    custom && path.isAbsolute(custom) ? custom : path.join(home, folder)
  return { id, label, dir: path.join(base, 'skills') }
})
export const sharedAgents = [
  'Windsurf',
  'Kimi Code CLI',
  'Qoder',
  'Amp',
  'OpenHands',
  'Goose',
  'Roo Code',
  'Kilo Code',
  'Droid',
  'Augment',
  'MiniMax Code',
  'Zed',
  'Warp',
]
export const sources = [
  targets[0],
  { ...targets[1], label: 'Agents' },
  {
    id: 'plugins',
    label: '插件缓存',
    dir: path.join(home, '.codex/plugins/cache'),
  },
  ...targets.slice(2),
]
export const roots = sources.map((x) => x.dir)
export function targetList(items) {
  return targets.map((t) => ({
    ...t,
    names: items
      .filter(
        (x) =>
          !x.backup &&
          (x.target === t.id || (t.id === 'codex' && x.target === 'shared')),
      )
      .map((x) => x.name.toLowerCase()),
  }))
}

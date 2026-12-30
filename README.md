# Skill Compass · 技能指南针

启动时自动扫描本机多个 Agent 的技能目录，按名称和说明分类，合并展示同名技能。用中文描述任务即可检索自己的技能。服务运行时每 30 分钟同步 GitHub 周榜。支持技能对比、收藏、GitHub 技能周榜、跨 Agent 安装和单个技能 ZIP 导出。

**[下载最新版本 SkillCompass.zip](https://github.com/bipenglei-byte/skill-compass-app/releases/latest/download/SkillCompass.zip)** · [版本说明和校验文件](https://github.com/bipenglei-byte/skill-compass-app/releases/latest) · [反馈问题](https://github.com/bipenglei-byte/skill-compass-app/issues)

## 三步启动

1. 安装 [Node.js 24 或更新版本](https://nodejs.org/)，在终端输入 `node -v` 可以查看版本。
2. 下载上方 **SkillCompass.zip** 并完整解压到打算长期保留的文件夹。发布包已带网页和运行依赖，无需运行 npm。GitHub 自动生成的 Source code 压缩包需要自行构建。
3. Windows 双击 **启动技能指南针.cmd**。macOS 和 Linux 在解压的 `SkillCompass` 目录运行 `node server.mjs --open`。若浏览器未自动打开，访问 [本地技能库](http://127.0.0.1:48628/)。关闭服务请用「设置 → 停止网页服务」。

每个人在自己的电脑上运行，服务只监听本机。首次打开会扫描自己的技能目录，应用包不带他人的技能文件、账号、历史和收藏。空库可从 [GitHub 周榜](http://127.0.0.1:48628/#weekly) 安装第一个技能。分享工具时请发上方下载链接。升级前先停止旧服务，保留个人数据目录，若安装了对话入口请沿用原路径。

![技能指南针的搜索首页，使用示例技能库](docs/preview.png)

## 部署到常用 Agent

| 想做的事 | 在哪里操作 |
| --- | --- |
| 安装榜单技能 | GitHub 周榜 → 选择部署目标 → 核对来源与路径 → 安装 |
| 复制已有技能 | 打开技能详情 → 部署此技能 → 选择目标 → 部署技能 |
| 带到另一台电脑 | 在上述任一入口选「下载 ZIP」，解压到对应目录或使用客户端的技能导入功能 |
| 从 Agent 对话里找技能 | 设置 → 部署技能指南针对话入口 → 选择目标 → 安装入口。新开会话，请它「用 skill-compass 找适合做 PPT 的技能」 |
| 启用 Codex 跨项目推荐 | 见下方「可选的 Codex 对话入口」。只有该步骤需要修改个人指令 |

部署目标不依赖本机安装检测。即使尚未安装对应客户端，也可预先写入目录。指南针入口依赖本机的 Node.js 和解压后的应用目录，换电脑需重新下载应用并在当地安装入口。设置里的入口只创建技能文件。移除此类入口时，请核对后删除所选目录中的 `skill-compass` 文件夹。使用 Codex 自动推荐的用户请按后文卸载。

| 常见目标 | 当前用户的技能目录 |
| --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | 保留原有 `~/.codex/skills`，也可选择共享目录 `~/.agents/skills` |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.zh.md) | 默认 `~/.dsh/skills`，设置绝对路径 `DSH_HOME` 后改用该目录下的 `skills`。适用于本机 Harness，普通网页聊天无法访问本机目录。 |
| [WorkBuddy](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) | 直装到 [个人目录](https://developer.cloud.tencent.com/article/2736484) `~/.workbuddy/skills` 后，在「技能 → 已安装」确认启用。也可选「WorkBuddy · ZIP 导入」，下载后用「技能 → 添加技能 → 上传技能」导入。 |
| [Claude Code](https://code.claude.com/docs/en/skills)、[Cursor](https://cursor.com/docs/context/skills)、[GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | `~/.claude/skills`、`~/.cursor/skills`、`~/.copilot/skills` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/)、[Antigravity](https://antigravity.google/docs/skills/)、[OpenCode](https://opencode.ai/docs/skills/) | `~/.gemini/skills`、`~/.gemini/config/skills`、`~/.config/opencode/skills` |
| [OpenClaw](https://docs.openclaw.ai/tools/skills)、[Hermes](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills/) | `~/.openclaw/skills`、`~/.hermes/skills`。Hermes 优先使用绝对路径环境变量 `HERMES_HOME` |
| Cline、Kiro、Qwen Code、CodeBuddy、TRAE、TRAE 国内版、Continue、通义灵码 | 分别在 `~/.cline`、`~/.kiro`、`~/.qwen`、`~/.codebuddy`、`~/.trae`、`~/.trae-cn`、`~/.continue`、`~/.lingma` 下的 `skills` 文件夹 |
| Windsurf、Kimi Code CLI、Qoder、Amp、OpenHands、Goose、Roo Code、Kilo Code、Droid、Augment、MiniMax Code、Zed、Warp | [共享目录](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) `~/.agents/skills`。写入一次即可，其他读取同一目录的客户端也能看到 |

安装成功表示文件已写入。各版本的目录支持、指令格式、依赖和权限不同，使用前请在目标客户端确认技能可见。自定义路径、远程环境或支持导入的网页端可用 ZIP 手动部署。导出的包包含所选技能子目录及其资源，请先检查内容、凭据和再分发许可。含嵌套技能、链接、部分隐藏或敏感文件的目录会被拒绝。每个技能最多 80 个文件、单文件 4 MB、总计 12 MB。仅安装可信来源。

## 从源码启动

安装 Node.js 24 和 npm 后运行以下命令。


```powershell
git clone https://github.com/bipenglei-byte/skill-compass-app.git
cd skill-compass-app
npm ci
npm run build
npm start
```

启动后打开 [本地技能库](http://127.0.0.1:48628/) 或 [GitHub 技能周榜](http://127.0.0.1:48628/#weekly)。在「设置 → 停止网页服务」关闭服务。

### 可选的 Codex 对话入口

双击 **安装对话入口.cmd** 或运行 `node cli.mjs install`。安装会将入口写入 `~/.agents/skills/skill-compass/`，备份个人指令，并在 `~/.codex/AGENTS.md` 加入可移除的跨项目推荐规则。新开 Codex 对话后可使用下面的示例。只使用网页时可以跳过此步。

仓库中的 `entry-template.md` 是安装模板，安装过程会填入本机脚本路径。已从其他目录安装过的用户可以继续使用原入口，迁移前请先在原目录卸载。

## 三种找技能的方式

1. 直接在 Codex 新对话描述要完成的工作，例如「帮我把收纳旧照片的想法整理成专业需求」。个人规则会引导 Codex 在明确、低风险的任务中挑选合适的技能。宿主是否加载规则、是否提供工具、项目指令和权限都会影响效果。
2. 指定入口。可以直接复制以下示例。

   ```text
   $skill-compass 我有哪些做视频的工具？请按策划、分镜、生成分组。
   $skill-compass 比较我的 PPT 技能，要能修改公式，先别开始制作。
   $skill-compass 找出可能被我遗忘的技能。
   $skill-compass 刷新技能库
   ```

3. 打开管理页，按 **Ctrl + K** 进入快捷检索，或按 **/** 聚焦搜索框。输入「发前帮我看」等中文短句，回车查看首项。按 Esc 返回。快捷键仅在此网页内生效。点星号收藏，用加号选择最多三个技能对比。

卡片底部的「复制调用」只复制技能名。点卡片，在详情里选择一条示例，可复制完整提问。粘贴到 Codex 后，根据自己的任务修改。只询问推荐不会自动运行候选。批量发送、删除、付费等操作继续遵循原有授权。

## 了解索引

- 「全部技能」按名称折叠本地来源。打开详情可查所有同名路径，先核对实际可用项。诊断页可查插件缓存、备份、文件头问题和重复来源。
- 扫描上表列出的个人技能目录、已核对的 Superpowers 链接及插件缓存。默认不跟随其他链接，也不遍历每个项目仓库。插件缓存和备份仅展示在诊断中。
- 本地命中不保证在当前会话可用。中文名和摘要为查找辅助，原始说明可在详情中查看。新技能依据文件头和名称做初步分类，未配置中文词条的技能可能保留英文。网页服务监听目录变化，每分钟自动检查新增目录，界面约每 12 秒读取最新索引，也可手动刷新。
- 网页搜索结合名称、别名、场景和适用条件，主要面向中文。当描述较长时建议保留动作和对象，如「设计网页」「查文献」。Codex 对话可先将上下文提炼为检索词。
- 「最近记录」最多保留 100 条，只记录技能标识、查看、复制、推荐及时间。无法观察其他对话里所有的执行情况。受限环境中检索可能退回临时内存，不计入个人历史。

## 关闭、恢复和卸载

「设置 → 所有项目按需推荐」可以关闭或恢复个人规则。关闭后仍可点名入口，Codex 自身的技能匹配也仍可正常工作。建议开新对话验证。运行安装对话入口命令后默认开启。

双击 **卸载对话入口.cmd** 或运行 `node cli.mjs uninstall` 移除指南针创建的个人入口和规则，保留原有内容、收藏、历史和网页程序。以后可用 **安装对话入口.cmd** 恢复。检测到手工改过的入口或规则时停止覆盖。备份和派生数据保存在用户目录的 `.skill-compass` 中。

入口及规则引用当前应用的绝对路径。若要移动，请先卸载对话入口并停止网页，再移动整个交付目录，之后重新安装。删除个人记录请在设置中清空；若要彻底移除本地数据，请先保留所需备份。

## 开发与验证

网页和 CLI 共享 SQLite 索引。在源码目录运行 npm run release 可生成 work/SkillCompass.zip 和 SHA-256 校验文件。修改界面后需重新运行 `npm run build`。verify 检查本机索引的完整性。单元测试在临时目录中生成样例。

```powershell
npm start
.\skill-compass.cmd search "整理产品需求"
.\skill-compass.cmd list
.\skill-compass.cmd inspect reframe
.\skill-compass.cmd diagnose
.\skill-compass.cmd verify
npm test
npm run browser
```

在其他终端运行网页之外的命令。浏览器测试使用 Edge 和临时数据，端口 48629。catalog.txt 仅提供常见名称的中文别名和检索提示。它不包含任何可运行的技能。测试和开发过程不需要改动原始技能文件。

## GitHub 技能周榜

从左侧导航、首页快捷入口或 [本地直达链接](http://127.0.0.1:48628/#weekly) 打开。周榜汇总 GitHub Trending 综合周榜及 Python、TypeScript、JavaScript、Shell、HTML、Markdown、Go、Rust 语言周榜。按来源仓库的本周新增 Star 降序排列，范围限于这些页面。

筛选有技能线索或已知包含技能的仓库，去重后最多检查 30 个候选。每个仓库挑一个通过目录与说明校验的技能，最多展示十个。常见仓库优先匹配已有中文摘要，新增候选使用原始介绍，可能是英文。

服务启动时同步 GitHub 周榜，运行期间每 30 分钟检查更新，无需保持页面打开。打开榜单也会检查缓存，可手动刷新，两次请求至少间隔一分钟。源站更新时间由 GitHub 决定。离线时显示最近快照，超过七天的快照不可安装。无后台开机任务。使用本机 GitHub CLI 读取公开目录信息，无 CLI 时尝试匿名访问 GitHub API。浏览和检索个人库无需联网。可设置环境变量 COMPASS_AUTO_SYNC=0 关闭后台周榜同步。打开周榜或手动刷新仍会请求 GitHub。只读取公开候选仓库，不发送本地技能、路径或检索词，也不会自动安装榜单技能。

点击仓库名可核对所选目录，展开原始介绍可查看文件数、大小和版本。选择目标后点击安装，只下载对应目录，按版本逐文件核对内容，暂存完整后写入选中的目标目录，再刷新本地索引。已有同名技能不会被替换。安装过程不会执行第三方脚本。请自行审查第三方技能说明和权限。外部应用、账号或依赖需要另行配置。在 Codex 中可用 $技能名，其他客户端请按各自的调用方式使用。

验收命令为 npm test、npm run weekly-ui、npm run weekly-live。后两项使用临时个人目录进行真实下载，完成后清除临时文件。榜单快照保存到个人 .skill-compass 目录下的 weekly-v1.json。

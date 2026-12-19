# Data Model & Contracts: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

## 1. 测试分层与校验矩阵

| 分层 | 运行命令 | 环境 | 覆盖范围 | 禁止事项 |
| --- | --- | --- | --- | --- |
| 源码单元单测 | `pnpm test:code` | 纯 Node（无 `jsdom`） | 后端与前端纯函数 I/O、状态机/控制器边界、配置表单草稿、`presets-patch`、`dependency-versions` | shell 脚本、静态文案/SVG/CSS 字面值、`renderToStaticMarkup`、`makeClientCtx`、真实短延时 |
| 发布产物门禁 | `pnpm test:dist` | 纯 Node（`dist` 必须新鲜） | 从 `HOST_ENTRIES`、`CLIENT_BUNDLE_FILES` 与 `package.json` `exports` 派生的全量产物、`npm pack --dry-run` 进出包边界、无 `lark-cli`、无 `dist/client.css` | `dist/client.js` 源码字符串断言 |
| 隔离实机端到端 | `.dsh/skills/real-device-test/` | 隔离同版本 DSH + Playwright Chrome | 三行激活与 dist 一致性、`lark_notify` 可见性与路由、`workspaceRoot` 热更新、插件页与主行/调度行配置页交互、控制台零报错 | 触碰 `~/.dsh`、回退全局 `dsh`、使用仓库或 worktree 作为工作区 |

## 2. 轮询脚本输出与退出契约

| 脚本 | 启动输出 | 状态变化输出 | 静默期输出 | 终态与退出码 |
| --- | --- | --- | --- | --- |
| `.specify/scripts/wait-pr-checks.sh` | 1 行（PR 标识与间隔） | 1 行（检查状态签名变化） | 0 行 | 全部 pass/skip 退出 0；任一 fail/cancel 立即打印失败项与链接并退出 1；连续错误超限退出 1 |
| `.specify/scripts/wait-pr-merge.sh` | 1 行至 stderr（PR 与基线计数） | 1 行至 stderr（state/mergeable/review/count 变化） | 0 行 | stdout 输出 `MERGED` / `CLOSED <at>` / `CONFLICTING` / `FEEDBACK` 并退出 0 |
| `.specify/scripts/wait-ci-run.sh` | 1 行（run-id 与间隔） | 1 行（name\|status 变化） | 0 行 | completed 且 success/skipped/neutral 退出 0；其余结论退出 1 |

## 3. 四重隔离实机拓扑

1. **隔离宿主缓存**：`<tmpdir>/dsh-rdt-host/dsh-<package.json锁定版本>`，安装与 `package.json` `@deepseek-ai/dsh-*` 严格一致的 `@deepseek-ai/dsh@0.3.0-rc.1`。
2. **隔离运行目录**：`<tmpdir>/dsh-rdt-runs/<profile>/`
   - `dsh-home/`（`DSH_HOME`）：仅存放本轮隔离 `profiles/<profile>/`。
   - `test-workspace/`（`RDT_WORKSPACE`）：预置样本文件，独立于插件仓库与主仓库根目录。
3. **路径重叠守卫**：`setup-env.sh`、`register-workspace.mjs`、`run-test.mjs`、`browser-test.mjs`、`gui-up.sh`、`gui-down.sh` 均执行路径规范化与前缀重叠校验，拒绝 `~/.dsh`、当前 worktree 及主仓库根目录。
4. **生命周期回收**：`gui-up.sh` 通过 Node detached 启动并落盘 `gui.pid`，失败自动触发 `gui-down.sh`；`gui-down.sh` 按 `gui.pid` 精确停止进程树并删除 `gui.pid`。

## 4. 技术文档单一归属映射

| 文档 | 唯一归属内容 | 引用方式 |
| --- | --- | --- |
| `.specify/constitution.md` | 原则 I-VII 硬约束、Governance 优先级与 Spec 阶段门禁表 | 其他文档仅以链接引用，不复述条款 |
| `docs/development.md` | 本地命令表、CI 说明、测试文件清单与分层概览、Spec Kit/scripts 清单、文件地图 | 链接指向宪章与 `real-device-test/SKILL.md` |
| `docs/i18n.md` | 元数据与前端字典结构规范、打包声明与隔离实机语言核对入口 | 链接指向 `development.md` |
| `docs/known-risks.md` | 宿主版本、打包与运行时风险说明 | 链接指向宪章、`how-it-works.md`、`real-device-test/SKILL.md` |
| `.dsh/skills/real-device-test/SKILL.md` | 四重隔离实机操作步骤、环境变量与本插件 A/B/C 用例表 | 链接指向 `cases.md` 与 `pitfalls.md` |

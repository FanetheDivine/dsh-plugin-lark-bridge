# Changelog

## [0.4.27] - 2026-12-24

## Unreleased

- 迁移模板精简 7 步 Spec Kit 流程，同步 `.dsh/skills/speckit-*`、`.specify/templates/`（新增 `research-template.md`、移除 `speckit-checklist` 与 `checklist-template.md`）以及 `AGENTS.md` 与 `docs/` 流程文档
- 重构测试套件为纯 Node 函数边界测试与确定性异步栅栏，移除 `jsdom`、静态资产与非插件脚本测试，并从 `tsdown.config.ts` 单一事实源推导全量产物新鲜度与打包回归检查
- 升级 `.specify/constitution.md` 至 v3.0.0（原则 II、IV、VII 与 Spec 阶段门禁），同步任务模板、流程技能与项目文档
- 新增 `.specify/scripts/wait-pr-checks.sh`、`.specify/scripts/wait-pr-merge.sh` 与 `.specify/scripts/wait-ci-run.sh` 克制输出轮询脚本
- 重构 `.dsh/skills/real-device-test/` 落实四重隔离，并适配 `dsh-plugin-lark-bridge` 三行装载、`lark_notify` 工具、同源路由、配置热重载及前端配置页端到端验证
- 将 `wait-ci-run.sh` 迁入 `.dsh/skills/release/scripts/`，新增 `.dsh/skills/release/scripts/wait-npm-version.sh` 轮询 npm 发布版本，并同步 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`
- 为 `package.json` 的 `dev` 与 `build` 脚本增加 `tsdown --logLevel warn`，收紧构建与监听输出噪音
- 升级全部 `@deepseek-ai/dsh-*` 依赖至 `0.4.0-alpha.1`、`dsh-plugin-meta-tools` 至 `0.2.2`，并同步对齐 `cordis` 子包、`schemastery`、`cosmokit` 与 `pnpm-workspace.yaml` 排除清单
- 适配 `0.4.0-alpha.1` 宿主接口：工作区校验与会话归属改用 `defaultEnvironmentId`、`environments.mainDirectory()` 与 `resolveBySession()`；`WorkspaceSelection` 增加默认环境变更失效；配置页向 `ModelSelect` 传入空 `useProjection` 回调；客户端注入键名改为 `remote:models` 与 `remote:agentPresets`；`cordis.patch.yml` 的 `compaction-basic` 显式配置 `retainTail: true`

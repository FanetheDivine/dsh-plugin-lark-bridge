# Feature Specification: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

**Feature Branch**: `refactor/107-template-test-constitution`

**Created**: 2026-12-20

**Status**: Approved

**Input**: User description: "将插件模板 D:\Git\self\dsh-plugin-template 的优化（commit 3658e9f：模板测试优化、隔离实机测试脚本、轮询脚本与宪章 v3.0.0）迁移到本项目，并照此优化项目自身的测试、宪章与脚本等。过往的 spec 不用管；本次任务暂时沿用旧 spec 流程。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

无未决项（用户已授权参照模板 commit `3658e9f` 自行推进完成实现、验证、PR 与合并）。

## Clarifications

### Session 2026-12-20

- [D-001] Q: 原 `tests/client.test.ts` 中除 `makeClientCtx` 与 `renderToStaticMarkup` 之外的纯状态逻辑（`workspaceOptions`、`AuthOverlay` reducer/signature、`StatusController`、`TaskStatusController`、`currentText`/`menuItems`、`TaskConfigForm`）如何处理? -> A: 删除 `tests/client.test.ts`、`tests/notify-card.test.ts`、`tests/client-bundle.test.ts` 及 `jsdom` 依赖，将纯状态逻辑迁入纯 Node 单元测试（`tests/client-logic.test.ts` 与 `tests/config-form.test.ts`），React 组件渲染与交互交由隔离实机测试验证。
- [D-002] Q: `.dsh/skills/real-device-test/` 迁移四重隔离后，后端与浏览器用例如何对齐本插件? -> A: 清除残留的模板 `demo_echo` / `prefix` / `demoEnabled` / `[data-dsh-template-demo]` 逻辑，改为验证本插件三行装载、`lark_notify` 可见性与路由、`workspaceRoot` 配置热更新、插件页、主行与调度行配置页交互及控制台零报错。
- [D-003] Q: `tests/managed-task-log.test.ts` 等测试中的真实 `setTimeout` 与未清理临时目录如何治理? -> A: 按宪章 v3.0.0 原则 II 确定性要求，改用显式 Promise 栅栏或假时钟控制，并在 `afterEach` 还原所有临时目录与 `process.env['DSH_HOME']`。

## Review Record

- 2026-12-20 | Decision: Approved | Scope: current full document | Open items: none | Risks: none

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 清理低价值与非确定性测试并强化纯函数单测与发布防线 (Priority: P1)

项目维护者运行 `pnpm test:code` 与 `pnpm run full-check` 时，测试套件在纯 Node 环境下确定性运行，只覆盖插件自身行为、`package-pack` 与 `dependency-versions`；构建产物清单从单一事实源动态派生，不再保留 shell 脚本、静态资源字面值、CSS 源码、`jsdom` 与假前端 `ctx` 测试。

**Why this priority**: 现有测试混杂了工作流 shell 测试、CSS/SVG/元数据字面值测试、`jsdom` 伪渲染与 `makeClientCtx` 假上下文，且 `tests/managed-task-log.test.ts` 等用例存在真实短延时导致的偶发失败。

**Independent Test**: 运行 `pnpm format && pnpm run full-check`，确认全部低价值与假 DOM 测试已移除，纯 Node 单测确定性通过，`test:dist` 从单一事实源校验全量产物、多行资产与进出包边界。

**Acceptance Scenarios**:

1. **Given** 非插件脚本、静态资源/CSS/元数据字面值、假前端 `ctx` 与 `jsdom` 测试（`tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/publish-guard.test.mjs`、`tests/metadata.test.ts`、`tests/icon.test.ts`、`tests/package-metadata.test.ts`、`tests/card-styles.test.ts`、`tests/client-bundle.test.ts`、`tests/client.test.ts`、`tests/notify-card.test.ts`），**When** 完成清理，**Then** 这些文件及 `package.json` 的 `jsdom` 依赖、`tests/helpers.ts` 的 `makeClientCtx`/`makeMessage`/`textBlock`/`makeUseWorkspaces`、`scripts/pack-report.mjs` 全部移除。 `[Unit: Function I/O]`
2. **Given** 插件后端与前端纯逻辑单测（含 `tests/client-logic.test.ts`、`tests/config-form.test.ts`、`tests/notify-node.test.ts`、`tests/plugin.test.ts`、`tests/pack-report.test.ts`、`tests/dist-freshness.test.ts`），**When** 运行 `pnpm test:code`，**Then** 所有用例在纯 Node 环境下使用确定性异步栅栏或假时钟执行，覆盖空值、非法值、失败与边界分支，测试后清理临时目录并还原环境变量，`vitest.config.ts` 开启 `clearMocks: true` 与 `restoreMocks: true`。 `[Unit: Function I/O]`
3. **Given** 多宿主入口（`index`、`lark-super-agent`、`sa-dispatch`）与浏览器产物（`client.js`），**When** 运行 `pnpm run full-check`，**Then** `tsdown.config.ts` 导出 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES`，`tests/support/dist-freshness.ts` 与 `tests/package-pack.test.ts` 据此与 `package.json` `exports` 自动派生全量产物、校验进出包边界、无 `lark-cli` 携带与无 `dist/client.css` 残留（移除 `dist/client.js` 源码字符串断言）；`tests/dependency-versions.test.ts` 兼容可选 `peerDependencies` 下界与 stale 条目校验。 `[Unit: Function I/O]`

---

### User Story 2 - 迁移克制输出轮询脚本并修复发版脚本顺序 (Priority: P1)

开发者与 Agent 执行 `/speckit-worktree-finish` 与 `/release` 时，通过 `.specify/scripts/` 轮询脚本获取克制、非 TTY 安全的单行进展输出，不再产生周期性全表刷新刷屏；`pnpm run release` 先运行 `pnpm format && pnpm run full-check` 再递增版本。

**Why this priority**: 消除后台等待任务的 `Refreshing ...` 上下文污染，同时防止发版脚本跳过构建产物门禁或在脏工作区递增版本号。

**Independent Test**: 在非 TTY 管道下使用桩 `WORKTREE_GH` 验证 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh` 的输出契约与退出码；核查 `package.json` `release` 脚本顺序。

**Acceptance Scenarios**:

1. **Given** `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`，**When** 在非 TTY 环境运行，**Then** 仅在启动、状态变化与终态输出简洁单行信息，未变化轮询周期输出 0 行，遇失败快速报错并支持瞬时网络/解析错误重试。
2. **Given** `package.json` 的 `release` 脚本，**When** 核查或执行发布命令，**Then** 命令依次执行 `pnpm format`、`pnpm run full-check`、`npm version patch`、`node scripts/release-archive.mjs`、`git push`、`git push --tags`。

---

### User Story 3 - 重构实机测试脚本为四重隔离并适配本插件实际功能 (Priority: P1)

维护者在真实 DSH 宿主上执行 `.dsh/skills/real-device-test/` 时，测试运行在完全隔离的同版本 `@deepseek-ai/dsh` 缓存、独立临时 `DSH_HOME`、独立 profile 与仓库外样本 `test-workspace` 中，验证本插件三行装载、工具可见性与路由、配置热更新及前后端 GUI 交互，并支持一键精准停止测试 GUI 进程。

**Why this priority**: 现有实机脚本触碰 `~/.dsh`、将仓库自身注册为工作区、依赖 Windows 专属 `netstat`、缺少 `gui-down.sh`、存在 `run-test.mjs` catch 重复执行缺陷，且脚本仍残留模板 `demo_echo` 用例导致无法真正验证本插件。

**Independent Test**: 执行 `setup-env.sh --export`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh`，验证四项隔离约束全部强制生效、本插件后端与浏览器用例全通、控制台零报错且 GUI 进程树被精准清理。

**Acceptance Scenarios**:

1. **Given** `.dsh/skills/real-device-test/scripts/setup-env.sh` 与 `register-workspace.mjs`，**When** 初始化隔离环境，**Then** 自动解析 `package.json` 锁定的 `@deepseek-ai/dsh-*` 确切版本并独立安装到临时缓存目录，创建独立 `DSH_HOME`、独立 profile 与样本 `test-workspace`，硬校验拒绝任何与 `~/.dsh`、当前 worktree 或主仓库重叠的路径，保留三行补丁并叠加隔离覆盖，支持 `--export` 且安装日志写隔离文件、控制台输出克制。 `[Real-Device: DSH]`
2. **Given** 隔离环境已就绪，**When** 运行 `run-test.mjs`，**Then** 强制要求 `RDT_DSH_PKG`、`RDT_WORKSPACE` 与 `DSH_HOME` 且校验隔离不变量，验证三行（主行、`lark-super-agent`、`preset-sa-dispatch`）激活与全部宿主产物哈希一致、`lark_notify` 仅对桥接会话可见与 JSON 路由响应、配置热更新不重启实例与未知键加载失败恢复，异常分支正确退出且不重复执行用例。 `[Real-Device: DSH]`
3. **Given** 隔离环境已就绪，**When** 运行 `gui-up.sh`、`browser-test.mjs` 与 `gui-down.sh`，**Then** `gui-up.sh` 校验隔离 `DSH_HOME` 与宿主入口、跨平台探测端口、Node detached 启动并记录真实 OS PID 到 `gui.pid`、剥离 ANSI 提取 URL/token 并失败回收；`browser-test.mjs` 验证对话冒烟、插件页启用、主行与 `lark-super-agent` 行配置页保存写盘且 `console.error` 与 `pageerror` 为 0；`gui-down.sh` 按 `gui.pid` 精准停止测试 GUI 进程并清理 `gui.pid`。 `[Real-Device: DSH]`

---

### User Story 4 - 升级项目宪章至 v3.0.0 并同步技能、模板与文档 (Priority: P2)

项目维护者与 Agent 执行 Spec Kit 与发版流程时，`.specify/constitution.md` v3.0.0、模板、技能与文档形成一致且单一归属的治理体系，无失效引用与模板名称残留。

**Why this priority**: 现有宪章 v2.3.0 与模板 v3.0.0 不对齐，文档仍引用已删测试与 `~/.dsh-local`，`release/SKILL.md` 仍残留 `dsh-plugin-template`。

**Independent Test**: 逐文件核查 `.specify/constitution.md`、`.specify/templates/tasks-template.md`、`.dsh/skills/speckit-*`、`.dsh/skills/release/SKILL.md`、`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md`，确认规则一致、无冲突表述、无失效引用。

**Acceptance Scenarios**:

1. **Given** `.specify/constitution.md`，**When** 升级至 v3.0.0，**Then** 保留 `dsh-plugin-lark-bridge` 原则 I 的共享依赖与 `peerDependencies` 约束，将原则 II 重构为五项测试原则，原则 IV 升级交付门禁为 `pnpm format && pnpm run full-check`，新增原则 VII「脚本输出克制」，并在 Governance 补充「Spec 阶段门禁」对照表。
2. **Given** `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md`、`.dsh/skills/release/SKILL.md` 与 `docs/`，**When** 完成同步，**Then** 清除 `Tests are OPTIONAL` 冲突表述，交付与发布流程接入 `.specify/scripts/wait-*.sh`，修复 `release/SKILL.md` 的包名残留，并更新 `docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 的测试清单、脚本清单、命令说明与已知风险。

---

### Edge Cases

- 在嵌套 git worktree（`worktrees/107-template-test-constitution`）中运行实机脚本时，隔离校验同时拒绝与当前 worktree 根目录和主仓库根目录重叠的路径。
- `gui-up.sh` 启动隔离 GUI 失败或超时时，自动触发 `gui-down.sh` 回收后台进程与 `gui.pid`。
- `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh` 遇瞬时 `gh` 错误或初始未注册检查时容错重试，连续失败超阈值后报清晰错误退出。
- Windows 下清理被管理 git 测试目录时，确保子进程结束后再移除临时目录并还原 `process.env['DSH_HOME']`。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 测试套件 MUST 仅覆盖插件自身行为、`package-pack` 与 `dependency-versions`，移除 `tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/publish-guard.test.mjs`、`tests/metadata.test.ts`、`tests/icon.test.ts`、`tests/package-metadata.test.ts`、`tests/card-styles.test.ts`、`tests/client-bundle.test.ts`、`tests/client.test.ts` 与 `tests/notify-card.test.ts`，同时移除 `package.json` 中的 `jsdom` 开发依赖与 `scripts/pack-report.mjs`。
- **FR-002**: `tests/helpers.ts` MUST 移除 `makeClientCtx`、`makeMessage`、`textBlock`、`makeUseWorkspaces` 与 `WorkspaceViewInput`，仅保留 `makeCtx`、`volatile` 与支持 `mutateResult` 的 `makeConfigFormScope`。
- **FR-003**: 前端纯状态逻辑（`workspaceOptions`、`getAuthOverlaySignature`、`reduceAuthOverlayState`、`StatusController`、`TaskStatusController`、`currentText`、`menuItems`、`TaskConfigForm`、`defaultTaskTypeField`）MUST 在纯 Node 单元测试（`tests/client-logic.test.ts` 与 `tests/config-form.test.ts`）中以假时钟和纯输入输出边界完整覆盖；`tests/notify-node.test.ts` 不再使用 `makeClientCtx`。
- **FR-004**: `tests/managed-task-log.test.ts`、`tests/plugin.test.ts`、`tests/bridge.test.ts`、`tests/sessions.test.ts` 与 `tests/state.test.ts` MUST 移除用于控制时序的真实 `setTimeout` 延时并改用显式 Promise 栅栏或假时钟，且在 `afterEach` 清理全部临时目录与还原 `process.env['DSH_HOME']`；`vitest.config.ts` MUST 开启 `clearMocks: true` 与 `restoreMocks: true` 并从 `DIST_TESTS` 移除 `tests/client-bundle.test.ts`。
- **FR-005**: `tsdown.config.ts` MUST 导出 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES`；`tests/support/dist-freshness.ts` 与 `tests/package-pack.test.ts` MUST 从 `tsdown.config.ts` 与 `package.json` `exports` 动态派生全量构建产物并校验进出包边界、无 `lark-cli`、无 `dist/client.css` 残留及移除 `dist/client.js` 源码字符串断言；`tests/support/pack-report.ts` 与 `tests/pack-report.test.ts` MUST 替代原 `scripts/pack-report.mjs` 与 `.mjs` 测试；`tests/dependency-versions.test.ts` MUST 兼容可选 `peerDependencies` 下界与 stale 条目校验。
- **FR-006**: `.specify/scripts/` MUST 新增 `wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`，遵守启动提示、状态变化单行输出、未变化期零输出、瞬时错误重试与终态摘要契约；`package.json` 的 `release` 脚本 MUST 先执行 `pnpm format && pnpm run full-check`。
- **FR-007**: `.dsh/skills/real-device-test/` MUST 实施四重隔离约束（同版本独立 `@deepseek-ai/dsh`、独立临时 `DSH_HOME`、独立 profile 与样本 `test-workspace`、禁止与 `~/.dsh` 及仓库/worktree 重叠），新增 `gui-down.sh`，重构 `setup-env.sh`、`register-workspace.mjs`、`gui-up.sh`、`mock-provider.mjs`、`run-test.mjs`、`browser-test.mjs`、`SKILL.md`、`cases.md` 与 `pitfalls.md`，全面适配 `dsh-plugin-lark-bridge` 的三行装载、工具、路由、配置页与零控制台报错检查。
- **FR-008**: `.specify/constitution.md` MUST 升级至 v3.0.0（原则 II、IV、VII 与 Governance 阶段门禁表），并同步 `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md`、`.dsh/skills/release/SKILL.md`、`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 与 `CHANGELOG.md`。

### Key Entities

- **纯 Node 单元与边界测试套件（`test:code`）**: 覆盖插件后端、调度服务与前端纯状态模型的确定性测试及依赖版本对齐检查。
- **单一事实源发布防线（`test:dist`）**: 基于 `tsdown.config.ts` 与 `package.json` `exports` 派生全量产物、多行资产与进出包边界。
- **克制输出轮询脚本（`.specify/scripts/wait-*.sh`）**: 非 TTY 安全的 PR CI、PR 合并与 Actions run 轮询工具。
- **四重隔离实机测试套件（`real-device-test`）**: 面向 `dsh-plugin-lark-bridge` 三行插件的隔离宿主端到端验证。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 测试套件中 `jsdom`、shell 脚本测试、CSS/SVG/静态文案测试、`renderToStaticMarkup` 静态 HTML 断言、`makeClientCtx` 前端假上下文、`dist/client.js` 源码字符串断言与真实短延时时序控制数量为 0。
- **SC-002**: `pnpm format && pnpm run full-check` 以退出码 0 稳定通过，无任何偶发超时失败。
- **SC-003**: 在非 TTY 管道下验证 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`，无 `Refreshing` 刷屏且退出码与状态输出准确。
- **SC-004**: 在四重隔离真实 DSH 宿主上跑通 `.dsh/skills/real-device-test/` 后端与浏览器端到端用例（控制台 0 error），本机 `~/.dsh` 与项目仓库零改动，且 `gui-down.sh` 停止后无残留测试 GUI 进程。
- **SC-005**: 宪章 v3.0.0、模板、技能与文档全部同步且无失效引用或模板残余名称。

## Assumptions

- 本次迁移保持 `@deepseek-ai/dsh-*` 锁定版本为 `0.3.0-rc.1`，不升级宿主依赖版本。
- `tests/presets-patch.test.ts` 作为包内 `cordis.patch.yml` 预设组合结构契约测试予以保留。

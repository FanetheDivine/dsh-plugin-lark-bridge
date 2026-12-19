# Research: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

**Branch**: `refactor/107-template-test-constitution` | **Date**: 2026-12-20

## 模板基线核查（`dsh-plugin-template` commit `3658e9f`）

`dsh-plugin-template` 在 commit `3658e9f` 完成了四部分重构：
1. **测试体系重构**：移除非插件 shell 脚本测试、静态元数据/文案测试、`renderToStaticMarkup` 静态 HTML 断言、`makeClientCtx` 前端假上下文与 `dist/client.js` 源码字符串断言；`tsdown.config.ts` 导出 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES` 作为单一事实源，`tests/support/dist-freshness.ts` 与 `tests/package-pack.test.ts` 动态派生全部产物并校验进出包边界；`tests/dependency-versions.test.ts` 使用 `yaml` 解析锁文件并校验可选 `peerDependencies` 下界；`vitest.config.ts` 开启 `clearMocks: true` 与 `restoreMocks: true`。
2. **克制输出轮询脚本与发版顺序修复**：`.specify/scripts/` 新增 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`；`package.json` `release` 改为先执行 `pnpm format && pnpm run full-check` 再递增版本。
3. **四重隔离实机测试重构**：`.dsh/skills/real-device-test/` 强制实施同版本独立 `@deepseek-ai/dsh` 缓存、独立临时 `DSH_HOME`、独立 profile 与独立样本 `test-workspace`、禁止与 `~/.dsh` 或插件仓库/主仓库重叠；新增 `gui-down.sh`；`gui-up.sh` 使用 Node detached 直启宿主获取跨平台精确 PID、Node `net` 跨平台检测端口、剥离 ANSI 提取 URL/token 并失败回收；`setup-env.sh` 支持 `--export` 且安装输出克制；`run-test.mjs` 修复 `catch` 重复执行用例缺陷；`browser-test.mjs` 增加 `console.error` 与 `pageerror` 零报错断言。
4. **宪章 v3.0.0 与治理同步**：`.specify/constitution.md` 升级至 v3.0.0（重构原则 II 为五项测试原则、升级原则 IV 交付门禁为 `pnpm format && pnpm run full-check`、新增原则 VII「脚本输出克制」、在 Governance 增加 Spec 阶段门禁表），并同步 `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md`、`.dsh/skills/release/SKILL.md` 与 `docs/`。

## 本项目现状核查（`dsh-plugin-lark-bridge`）

1. **多入口与多行结构**：
   - `tsdown.config.ts` 有 3 个宿主入口（`index`、`lark-super-agent`、`sa-dispatch`）与 1 个浏览器入口（`client.js`），打包产物还会通过 `inlineClientCss` 内联样式并删除 `dist/client.css`。
   - `package.json` 已包含 `yaml`、`playwright` 与 `jsdom`（`jsdom` 仅用于 `tests/client.test.ts` 与 `tests/notify-card.test.ts`，迁移后可移除）。
   - `cordis.patch.yml` 插入 3 行：`dsh-plugin-lark-bridge`、`lark-super-agent`、`preset-sa-dispatch`（`SA-调度会话`）。
2. **现有测试违规与缺陷**：
   - 非插件脚本与静态资产测试：`tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/publish-guard.test.mjs`、`tests/metadata.test.ts`、`tests/icon.test.ts`、`tests/package-metadata.test.ts`、`tests/card-styles.test.ts`。
   - 假前端 `ctx` / 静态 HTML / `jsdom` / 产物执行测试：`tests/client-bundle.test.ts`、`tests/client.test.ts`、`tests/notify-card.test.ts`、`tests/helpers.ts` 中的 `makeClientCtx` / `makeMessage` / `textBlock` / `makeUseWorkspaces`。
   - 需要保留的纯前端逻辑：`workspaceOptions`、`getAuthOverlaySignature`、`reduceAuthOverlayState`、`StatusController`、`TaskStatusController`、`currentText`、`menuItems`、`TaskConfigForm` / `defaultTaskTypeField`、`registerNotifyDefinition`。这部分逻辑应以纯 Node 测试覆盖（不依赖 `jsdom`、`renderToStaticMarkup` 或 `makeClientCtx`）。
   - 确定性与真实延时问题：`tests/managed-task-log.test.ts` 使用 `setTimeout(resolve, 80)`（`docs/development.md` 已记录其在高负载或含 git 提交时偶发失败）；`tests/plugin.test.ts` 含 `setTimeout(resolve, 20)` 与未清理的临时目录及 `DSH_HOME`；`tests/bridge.test.ts` 含 `sleep(300)` / `sleep(60)` / `sleep(WINDOW_MS + 20)` 与未清理的临时目录；`tests/sessions.test.ts` 与 `tests/state.test.ts` 也有未清理的临时目录。
   - `scripts/pack-report.mjs` 仅服务于测试，可迁入 `tests/support/pack-report.ts` 与 `tests/pack-report.test.ts`。
3. **现有实机测试遗留问题**：
   - `.dsh/skills/real-device-test/scripts/` 仍停留在旧版本且残留模板的 `demo_echo` / `prefix` / `demoEnabled` / `[data-dsh-template-demo]` 逻辑，与 `dsh-plugin-lark-bridge` 实际配置、工具和界面不匹配；`.dsh/skills/release/SKILL.md` 第 34 行也残留 `dsh-plugin-template`。
   - 重构时需同时落实四重隔离，并把后端与浏览器实机用例替换为验证 `dsh-plugin-lark-bridge` 真实行为（三行装载、`lark_notify` 工具可见性与路由、`workspaceRoot` 配置热更新、插件页、主行与调度行配置页、零控制台报错）。
4. **文档与技能**：
   - `.specify/constitution.md` 当前为 v2.3.0（已含原则 VI，缺原则 II 重构、原则 IV `full-check` 升级、原则 VII 与 Governance 阶段门禁表）。
   - `.dsh/skills/speckit-worktree-finish/SKILL.md` 仍使用 `gh pr checks --watch` 与内联循环；`release/SKILL.md` 仍使用 `gh run watch`；`speckit-tasks/SKILL.md` 与 `.specify/templates/tasks-template.md` 仍保留 `Tests are OPTIONAL`；`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 存在失效测试引用与旧 `~/.dsh-local` 说明。

## 技术决策

1. **提取 `src/client/` 中的纯逻辑测试到纯 Node 套件**：删除 `tests/client.test.ts`、`tests/notify-card.test.ts` 与 `tests/client-bundle.test.ts`，在 `tests/client-logic.test.ts` 与 `tests/config-form.test.ts` 用纯 Node 覆盖 `workspaceOptions`、`AuthOverlay` reducer/signature、`StatusController`、`TaskStatusController`、`PresetSelect` 纯数据函数与 `TaskConfigForm`，移除 `jsdom` 依赖。
2. **保留 `tests/presets-patch.test.ts`**：`cordis.patch.yml` 定义了 `SA-调度会话` 预设与宿主工具/压缩组契约（如 `meta-tools` 的 `session_create: false`），属于包内运行组合配置契约而非静态文案测试。
3. **实机测试保留 `cordis.patch.yml` 的三行插入并叠加隔离覆盖**：`setup-env.sh` 在 `dsh plugin add` 生成的补丁基础上追加隔离覆盖项（设置 `workspaceRoot` 为隔离工作区路径、启用 HMR、加载 `rdt-mock`、隔离存储与会话目录），确保三行与 `SA-调度会话` 预设均正常装载。

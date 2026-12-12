---

description: "Task list for 100-upgrade-dsh-deps"
---

# Tasks: 升级 DSH 依赖并规范传递 peer 依赖

**Input**: Design documents from `specs/100-upgrade-dsh-deps/`

**Prerequisites**: `plan.md` (Approved), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/dependencies.md`, `quickstart.md`

**Organization**: 按用户故事分阶段执行。每个阶段对应一个 git commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`）
- 描述含确切文件路径

## Phase 1: Setup（依赖对齐与锁文件更新）

**Purpose**: 将直接依赖、开发依赖与工作区发布年龄排除清单对齐至 `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1`、React 19 与配套传递 peer 依赖，并提交设计产物。

- [X] T001 更新 `package.json`：`dependencies["dsh-plugin-meta-tools"]` 改为 `0.2.1`；全部 `@deepseek-ai/dsh-*` devDependencies 锁定 `0.3.0-rc.1`；`@deepseek-ai/cordis` 改为 `~4.2.0`、`@deepseek-ai/cordis-plugin-loader` 改为 `~1.2.0`、`@deepseek-ai/schemastery` 改为 `~3.20.0`；`react` 与 `react-dom` 改为 `^19.3.1`、`@types/react` 与 `@types/react-dom` 改为 `~19.3.0`
- [X] T002 [P] 更新 `pnpm-workspace.yaml`：`minimumReleaseAgeExclude` 中的 `@deepseek-ai/dsh-*` 更新为 `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1`，并列入同步升级且新发布的 `@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/cordis-plugin-loader@1.2.0`、`@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0`、`@deepseek-ai/cosmokit@1.10.0`、`@deepseek-ai/schemastery@3.20.0`
- [X] T003 运行 `pnpm install` 刷新 `pnpm-lock.yaml` 并验证 `pnpm peers check` 通过，核对锁文件中 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`、`@deepseek-ai/cosmokit`、`@deepseek-ai/schemastery` 与 `@deepseek-ai/dsh-*` 仅解析出单一对齐版本
- [X] T004 提交 Phase 1 commit：`package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 与 `specs/100-upgrade-dsh-deps/`

**Checkpoint**: 依赖清单、工作区排除清单与锁文件均已对齐至 `0.3.0-rc.1` 与传递 peer 目标版本。

---

## Phase 2: User Story 1 - 对齐 0.3.0-rc.1、传递 peer 依赖与适配接口 (Priority: P1) 🎯 MVP

**Goal**: 补齐 3 个 `0.3.0-rc.1` 客户端开发依赖，适配 4 项破坏性接口与目录变化，同步测试断言与标准预设快照，通过全部静态检查、单元测试与打包产物测试。

**Independent Test**: `pnpm peers check`、`pnpm format && pnpm check && pnpm build` 退出码均为 0。

### Implementation for User Story 1

- [X] T005 [US1] 补齐 `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 中 `dsh-client-ui-model-selection@0.3.0-rc.1` 源码所需开发依赖（`@deepseek-ai/dsh-api-settings-controller`、`@deepseek-ai/dsh-client-ui-responsive`、`@deepseek-ai/dsh-util-text-search` 均锁定 `0.3.0-rc.1`），并确认 `pnpm peers check` 无问题
- [X] T006 [P] [US1] 更新 `tests/package-pack.test.ts`：`dsh-plugin-meta-tools` 依赖版本断言从 `0.2.0` 改为 `0.2.1`
- [X] T007 [P] [US1] 更新 `tests/support/standard-preset.yml`：同步为 `@deepseek-ai/dsh-web-app@0.3.0-rc.1` 的 `presets/standard.patch.yml`
- [X] T008 [P] [US1] 扩展 `tests/dependency-versions.test.ts`：校验 `pnpm-lock.yaml` 中全部 `@deepseek-ai/dsh-*` 与 `@deepseek-ai/cordis*`/`cosmokit`/`schemastery` 各有唯一对齐版本且列入 `minimumReleaseAgeExclude`
- [X] T009 [P] [US1] 适配 `src/index.ts` 与 `src/lark-super-agent/managed/index.ts`：用 `@deepseek-ai/dsh-tools/pipeline` 的 `AgentToolRegistry` 与 `ctx.tools.include()` 替代 `ctx.tools.register(..., { when })`，在初始化已有 Agent、`agent/created` 与 `agent/pre-step` 中同步更新 `lark_notify` 与 `send_report` 的按会话可见性
- [X] T010 [P] [US1] 适配前端客户端模块：`src/client/index.ts` 导入 `@deepseek-ai/dsh-client-ui-responsive/client`；`src/client/model-defaults.ts` 改从 `@deepseek-ai/dsh-api-settings-controller/types` 导入 `ModelCatalogModel`；`src/client/config-page.tsx`、`src/client/task-config.tsx` 与 `src/client/task-model-field.tsx` 透传 `useMobile` 与 `useDocumentPortal` 至 `ModelSelect`
- [X] T011 [P] [US1] 更新前端测试夹具与测试：`tests/support/primitives.ts` 路径更新至 `@deepseek-ai/dsh-client-ui-primitives/src/client/*`；`tests/client.test.ts` 中 `ConfigPageProps` 与 `TaskConfigPageProps` 补充 `useMobile` 与 `useDocumentPortal` 桩
- [X] T012 [US1] 更新 `tests/helpers.ts`、`tests/plugin.test.ts` 与 `tests/lark-super-agent-index.test.ts`：`makeCtx()` 支持 `tools.include(registry)` 并经 `agent/created` 验证按会话可见性
- [X] T013 [US1] 运行 `pnpm format && pnpm check && pnpm build`（若遇 `managed-task-log`/`worktree-extension`/`sync-main` 偶发本机超时或 shim 问题则单独复验确认），确认全部检查与构建产物测试通过
- [X] T014 [US1] 提交 Phase 2 commit：更新后的依赖清单/锁文件、适配后的 `src/`、测试文件与修订后的 `specs/100-upgrade-dsh-deps/`

**Checkpoint**: US1 独立完成，门禁与打包回归全部通过。

---

## Phase 3: User Story 2 - 沉淀传递 peer 依赖对齐规则 (Priority: P1)

**Goal**: 修订宪章原则 I 固化传递 peer 依赖对齐与排除要求，更新文档版本引用、机制说明与 `CHANGELOG.md`，遵守单一归属规则。

**Independent Test**: `.specify/memory/constitution.md` 版本升至 `2.2.0` 且原则 I 含传递 peer 依赖规则；`docs/` 通过链接引用宪章原则 I；质量门禁通过。

### Implementation for User Story 2

- [X] T015 [US2] 修订 `.specify/memory/constitution.md`：按 `speckit-constitution` 规范将版本从 `2.1.0` 升至 `2.2.0`（MINOR），在原则 I「宿主依赖版本」补充核对目标 `@deepseek-ai/dsh` 的传递依赖与传递 `peerDependencies`（含 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 等）的要求，要求锁文件单一对齐并将同期新发布包列入 `minimumReleaseAgeExclude`
- [X] T016 [P] [US2] 更新 `docs/known-risks.md`：第 6 行宿主锁定版本改为 `0.3.0-rc.1`，第 181 行覆写对照的 meta-tools 版本改为 `0.2.1`，「安装 rc 依赖」与「共享宿主实例」保持通过链接引用宪章原则 I
- [X] T017 [P] [US2] 更新 `docs/development.md` 与 `docs/how-it-works.md`：`docs/development.md` 第 156 行标准预设快照注记改为 `0.3.0-rc.1` 并补充链接指向宪章原则 I；`docs/how-it-works.md` 同步 `AgentToolRegistry` 动态工具可见性说明
- [X] T018 [US2] 更新 `CHANGELOG.md`：新增 `Unreleased` 条目记录 DSH `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1`、React 19 升级、接口适配、传递 peer 依赖校验与宪章原则 I 修订
- [X] T019 [US2] 运行 `pnpm format && pnpm check && pnpm build`，确认文档与宪章更新后门禁继续通过
- [X] T020 [US2] 提交 Phase 3 commit：`.specify/memory/constitution.md`、`docs/known-risks.md`、`docs/development.md`、`docs/how-it-works.md`、`CHANGELOG.md`

**Checkpoint**: US2 独立完成，宪章与文档遵守单一归属原则且门禁通过。

---

## Phase 4: User Story 3 - 实机测试、合并 PR 与发布 0.4.23 (Priority: P1)

**Goal**: 在 `0.3.0-rc.1` 隔离真实宿主完成前后端实机测试并记录报告，完成交付前门禁。

**Independent Test**: `real-device-report.md` 记录 `0.3.0-rc.1` 真实宿主前后端验证全部通过。

### Implementation for User Story 3

- [X] T021 [US3] 使用 `real-device-test` skill 搭建隔离 `0.3.0-rc.1` 宿主测试 profile（`~/.dsh-local/dsh-0.3.0-rc.1`），执行后端实机测试（主行、`lark-super-agent`、`sa-dispatch` 装载、工具表无重复、`lark_notify`/`send_report` 动态显隐、`session_create`）与浏览器 GUI 实机测试（插件详情页、配置页、弹窗及 React 19 下 `ModelSelect` 与卡片渲染无控制台错误）
- [X] T022 [US3] 将实机验证结果写入 `specs/100-upgrade-dsh-deps/real-device-report.md`，清理测试 profile 目录并确认无一次性驱动脚本留在仓库中
- [X] T023 [US3] 更新 `specs/100-upgrade-dsh-deps/tasks.md` 勾选状态，运行最终 `pnpm format && pnpm check && pnpm build`，并提交 Phase 4 commit：`specs/100-upgrade-dsh-deps/real-device-report.md`、`specs/100-upgrade-dsh-deps/tasks.md`

**Checkpoint**: 实机测试通过并留档，分支准备好交付与合并。

---

## Phase 5: Polish & 合并收尾发版

**Purpose**: 走 `speckit-worktree-finish` 合并 PR 并清理 worktree，随后在主工作区同步 `main` 并执行 `pnpm run release` 发布 `0.4.23`。

- [ ] T024 执行 `/speckit-worktree-finish`：同步 `origin/main`、校验 spec 编号、推送 `chore/100-upgrade-dsh-deps`、创建 PR、等待 CI `check` 通过、合并 PR 至 `main` 并清理 `worktrees/100-upgrade-dsh-deps`
- [ ] T025 在主工作区切回后运行 `git pull --ff-only`，执行 `pnpm run release`（检查、格式化、`npm version patch` 递增至 `0.4.23`、归档 `changelogs/CHANGE.0.4.23.md`、推送 commit 与 `v0.4.23` tag）
- [ ] T026 核对 GitHub Actions `publish` job 成功完成且 npm registry 可查询到 `dsh-plugin-lark-bridge@0.4.23`

---

## Dependencies & Execution Order

- **Phase 1（Setup）**: 已完成并提交（`42332b0`）。
- **Phase 2（US1）**: T005 ~ T008 已完成；T009 ~ T012 可并行推进；T013 门禁与 T014 提交顺序执行。
- **Phase 3（US2）**: 依赖 Phase 2 门禁通过。
- **Phase 4（US3）**: 依赖 Phase 2 构建产物与 Phase 3 文档完成。
- **Phase 5（合并收尾发版）**: 依赖 Phase 4 实机验证通过。

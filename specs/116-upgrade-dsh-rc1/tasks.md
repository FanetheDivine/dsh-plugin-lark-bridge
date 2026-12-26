---

description: "Task list for upgrading dsh-plugin-lark-bridge to DSH 0.4.0-rc.1"
---

# Tasks: 升级插件至 DSH 0.4.0-rc.1

**Input**: Design documents from `specs/116-upgrade-dsh-rc1/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `contracts/host-compat.md`, `quickstart.md`

## Phase 1: Setup

**Purpose**: 核对当前依赖基线与目标宿主包版本元数据

- [X] T001 核对 `package.json`、`pnpm-workspace.yaml` 与 `@deepseek-ai/dsh@0.4.0-rc.1` 的直接及共享 vendor 依赖基线

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 确认 `@deepseek-ai/dsh@0.4.0-rc.1` 兼容契约与标准预设快照基线

- [X] T002 核对 `tests/support/standard-preset.yml`、`cordis.patch.yml` 与 `specs/116-upgrade-dsh-rc1/contracts/host-compat.md` 中的宿主契约清单

**Checkpoint**: 目标版本与契约基线确认完成，可按优先级推进各 User Story

---

## Phase 3: User Story 1 - 对齐 0.4.0-rc.1 宿主与共享核心依赖版本 (Priority: P1) 🎯 MVP

**Goal**: 将插件全部 `@deepseek-ai/dsh-*`、`cordis`、`cordis-plugin-{group,include,loader}`、`schemastery`、`cosmokit` 与 `minimumReleaseAgeExclude` 升级对齐到 `0.4.0-rc.1` 并完成锁文件安装

**Independent Test**: 运行 `pnpm test:code -- tests/dependency-versions.test.ts`、`pnpm test:code -- tests/presets-patch.test.ts` 与 `pnpm peers check` 验证版本单一解析、排除列表完备及标准预设一致

### Tests for User Story 1

- [X] T003 [US1] 运行 `tests/dependency-versions.test.ts` 与 `tests/presets-patch.test.ts` 确认升级前基线门禁

### Implementation for User Story 1

- [X] T004 [US1] 更新 `package.json`：锁定全部 `@deepseek-ai/dsh-*` 为 `0.4.0-rc.1`，并对齐 `@deepseek-ai/cordis`（`~4.3.0`）、`@deepseek-ai/cordis-plugin-{group,include,loader}`（`~1.3.0`）与 `@deepseek-ai/schemastery`（`~3.21.0`）
- [X] T005 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 并执行 `pnpm install` 生成 `pnpm-lock.yaml`（依赖 T004）
- [X] T006 [US1] 补齐并清理 `pnpm-workspace.yaml` 中因 `0.4.0-rc.1` 新增、变更或移除的 `@deepseek-ai/*` 传递依赖条目，并运行 `tests/dependency-versions.test.ts`、`tests/presets-patch.test.ts` 与 `pnpm peers check`（依赖 T005）

**Checkpoint**: 依赖升级与锁文件安装完成，版本对齐与预设基线校验通过

---

## Phase 4: User Story 2 - 适配 `MessageSourceMap` 类型模块迁移并复核宿主 API (Priority: P1)

**Goal**: 将插件全部 6 处 `MessageSourceMap` 模块声明扩展从 `@deepseek-ai/dsh-llm` 迁移至 `@deepseek-ai/dsh-llm/types`，并复核跨端导入与现有宿主 API 适配

**Independent Test**: 运行 `pnpm typecheck` 与消息来源相关的源码单元测试（`tests/bridge.test.ts`、`tests/lark-super-agent-service.test.ts`、`tests/managed-task-log.test.ts`、`tests/managed-task-rules.test.ts`、`tests/sa-dispatch-notes.test.ts`），确认零类型错误且运行行为正确

### Tests for User Story 2

- [ ] T007 [US2] 核对 `tests/bridge.test.ts`、`tests/lark-super-agent-service.test.ts`、`tests/managed-task-log.test.ts`、`tests/managed-task-rules.test.ts` 与 `tests/sa-dispatch-notes.test.ts` 对消息 `source` 键的覆盖情况，确认升级兼容性测试边界

### Implementation for User Story 2

- [ ] T008 [P] [US2] 将 `src/message.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'` 并复核类型导入路径
- [ ] T009 [P] [US2] 将 `src/lark-super-agent/service.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'`
- [ ] T010 [P] [US2] 将 `src/lark-super-agent/managed/dispatch-message.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'` 并复核类型导入路径
- [ ] T011 [P] [US2] 将 `src/lark-super-agent/managed/dispatch-notes-injector.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'`
- [ ] T012 [P] [US2] 将 `src/lark-super-agent/managed/task-log-injector.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'`
- [ ] T013 [P] [US2] 将 `src/lark-super-agent/managed/task-rules.ts` 中的 `declare module '@deepseek-ai/dsh-llm'` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'`
- [ ] T014 [US2] 运行 `pnpm typecheck`、`pnpm run build:types` 及 US2 关联消息单元测试，复核全仓库跨端 `Context` 类型隔离与宿主 API 兼容情况（依赖 T006、T008–T013）

**Checkpoint**: 全部 `MessageSourceMap` 声明扩展迁移完成，源码与客户端类型检查及消息测试零错误通过

---

## Phase 5: User Story 3 - 同步文档、预设基线复核与质量门禁 (Priority: P2)

**Goal**: 同步技术文档与变更日志至 `0.4.0-rc.1`，完成质量门禁与隔离实机全链路测试

**Independent Test**: 执行 `pnpm format && pnpm run full-check` 与隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机全量测试全部通过

### Implementation for User Story 3

- [ ] T015 [P] [US3] 更新 `docs/known-risks.md`（宿主版本 `0.4.0-rc.1`）与 `docs/development.md`（标准预设快照版本 `0.4.0-rc.1`）
- [ ] T016 [P] [US3] 在 `CHANGELOG.md` 的 `## Unreleased` 下记录本次 `0.4.0-rc.1` 升级、依赖对齐与 `MessageSourceMap` 迁移条目

**Checkpoint**: 文档与变更记录同步完成

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 质量门禁、测试合规审查与隔离实机端到端验证

- [ ] T017 审查仓库内全部测试与引用路径是否符合 `.specify/constitution.md` 原则 II（纯 Node 确定性、无假 DOM/静态文案测试）及原则 V（公开引用）
- [ ] T018 执行 `pnpm format && pnpm run full-check` 验证格式化、类型检查、lint、源码单测、构建与产物测试（`tests/package-pack.test.ts`、`tests/dist-freshness.test.ts`）全部退出码为 0
- [ ] T019 在隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 宿主执行完整实机测试（`.dsh/skills/real-device-test/scripts/setup-env.sh`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh --clean`），验证 A1、B1–B4 与 C1–C5 全部通过且控制台零报错

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** -> **Foundational (Phase 2)** -> **US1 (Phase 3)** -> **US2 (Phase 4)** -> **US3 (Phase 5)** -> **Polish (Phase 6)**。
- **US1 (Phase 3)** 是所有后续编译验证的前置依赖：必须先完成 `0.4.0-rc.1` 依赖安装，TypeScript 才能依据新版 `@deepseek-ai/dsh-llm/types` 验证 **US2 (Phase 4)**。
- **US2 (Phase 4)** 内部 T008–T013 修改不同文件，可并行执行。
- **US3 (Phase 5)** 内部 T015 与 T016 修改不同文档文件，可并行执行。

### MVP Scope

- **MVP = Phase 1 + Phase 2 + Phase 3 (US1) + Phase 4 (US2)**：使插件在 `0.4.0-rc.1` 宿主依赖下完整安装、通过类型检查与源码/产物构建。

### Parallel Opportunities

- US2 中 T008–T013 可同时编辑 6 个独立源文件。
- US3 中 T015 与 T016 可同时更新文档与 `CHANGELOG.md`。

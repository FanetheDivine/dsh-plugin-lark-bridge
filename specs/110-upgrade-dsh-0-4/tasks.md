---

description: "Task list for upgrading dsh-plugin-lark-bridge to DSH 0.4.0-alpha.1 and meta-tools 0.2.2"
---

# Tasks: 升级插件至 DSH 0.4.0-alpha.1

**Input**: Design documents from `/specs/110-upgrade-dsh-0-4/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/host-compat.md`, `quickstart.md`

## Phase 1: Setup

**Purpose**: 核对当前工作区基线与目标版本元数据

- [X] T001 核对当前工作区 `package.json`、`pnpm-workspace.yaml` 与目标 `@deepseek-ai/dsh@0.4.0-alpha.1` 依赖对齐基线

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 核对目标宿主与 `dsh-plugin-meta-tools@0.2.2` 的接口清单，为各 User Story 准备版本与契约依据

- [X] T002 核对 `@deepseek-ai/dsh@0.4.0-alpha.1` 传递依赖清单并记录 `specs/110-upgrade-dsh-0-4/research.md` 中的精确锁版本范围

**Checkpoint**: 目标版本清单明确，各 User Story 可按优先级推进

---

## Phase 3: User Story 1 - 对齐宿主与 meta-tools 依赖版本 (Priority: P1) 🎯 MVP

**Goal**: 将插件全部 `@deepseek-ai/dsh-*`、`cordis`、`schemastery`、`dsh-plugin-meta-tools` 与 `minimumReleaseAgeExclude` 升级对齐到 `0.4.0-alpha.1` / `0.2.2` 并完成锁文件安装

**Independent Test**: 运行 `pnpm test:code -- tests/dependency-versions.test.ts` 与 `pnpm peers check` 验证版本单一解析与排除列表完备

### Tests for User Story 1

- [X] T003 [US1] 核对并运行 `tests/dependency-versions.test.ts` 以确认升级前基线约束与升级后失败门禁

### Implementation for User Story 1

- [X] T004 [US1] 更新 `package.json`：锁定全部 `@deepseek-ai/dsh-*` 为 `0.4.0-alpha.1`、升级 `dsh-plugin-meta-tools` 为 `0.2.2`、新增 `@deepseek-ai/dsh-agent-team` 与 `@deepseek-ai/dsh-client-ui-session`、对齐 `cordis` 与 `schemastery`
- [X] T005 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 并执行 `pnpm install` 生成对齐的 `pnpm-lock.yaml`
- [X] T006 [US1] 补充 `pnpm-workspace.yaml` 中因 `0.4.0-alpha.1` 新增的传递 `dsh-*` 与共享依赖条目并验证 `tests/dependency-versions.test.ts` 与 `pnpm peers check`

**Checkpoint**: 依赖安装完成，`dependency-versions.test.ts` 通过

---

## Phase 4: User Story 2 - 适配调度工作区与 `session_create` 契约 (Priority: P1)

**Goal**: 将服务端工作区主目录校验与会话工作区匹配迁移到 `defaultEnvironmentId`、`environments.mainDirectory()` 与 `resolveBySession()`

**Independent Test**: 运行 `tests/lark-super-agent-service.test.ts` 覆盖正常读取、缺失环境抛错、多工作区共享目录与未注册工作区

### Tests for User Story 2

- [ ] T007 [US2] 在 `tests/lark-super-agent-service.test.ts` 更新工作区测试桩为 `defaultEnvironmentId` + `environments.mainDirectory()`，并新增多工作区共享主目录 `resolveBySession()` 优先匹配、缺失 `defaultEnvironmentId` 或 `mainDirectory()` 抛错/空串的边界用例

### Implementation for User Story 2

- [ ] T008 [P] [US2] 按 `specs/110-upgrade-dsh-0-4/data-model.md` 更新 `src/lark-super-agent/api.ts` 中的 `WorkspaceLike.id`、`WorkspaceLike.defaultEnvironmentId` 与 `WorkspaceRegistryLike.environments`、`WorkspaceRegistryLike.resolveBySession`
- [ ] T009 [US2] 在 `src/lark-super-agent/service.ts` 改造 `registeredWorkspace()` 与 `workspaceOf()` 使用 `environments.mainDirectory()` 与 `resolveBySession()`，并更新 `manageSession()` 调用（依赖 T008）
- [ ] T010 [US2] 对照 `dsh-plugin-meta-tools@0.2.2` 确认 `src/sa-dispatch/session-create.ts` 参数与工作区创建流程一致性并运行 `tests/sa-dispatch.test.ts` 与 `tests/lark-super-agent-service.test.ts`

**Checkpoint**: 调度服务工作区解析与边界测试全部通过

---

## Phase 5: User Story 3 - 修复插件配置页模型选择器与客户端连接 (Priority: P1)

**Goal**: 修复配置页 `ModelSelect` 缺少 `useProjection` 导致的运行时崩溃，并将客户端远程服务键名迁移为冒号格式

**Independent Test**: 通过纯 Node 边界测试与类型检查，并在隔离 `0.4.0-alpha.1` 宿主 GUI 验证主行与调度行配置页交互

### Tests for User Story 3

- [ ] T011 [P] [US3] 在 `tests/client-logic.test.ts` 新增配置页 `ModelSelectProps.useProjection` 空投影函数（`emptyModelProjection`）与客户端远程服务注入键名常量边界测试

### Implementation for User Story 3

- [ ] T012 [P] [US3] 按 `specs/110-upgrade-dsh-0-4/data-model.md` 在 `src/client/config-page.tsx` 导出并向 `ModelSelect` 传入 `ModelSelectProps.useProjection` 安全空回调 `emptyModelProjection`
- [ ] T013 [US3] 在 `src/client/task-model-field.tsx` 向 `ModelSelect` 传入 `ModelSelectProps.useProjection` 安全空回调 `emptyModelProjection`（依赖 T012）
- [ ] T014 [P] [US3] 在 `src/client/index.ts` 导出并使用客户端远程服务键名常量，将 `'remote.models'` 与 `'remote.agentPresets'` 替换为 `'remote:models'` 与 `'remote:agentPresets'`

**Checkpoint**: 前端配置页编译与客户端逻辑单测通过

---

## Phase 6: User Story 4 - 对齐压缩配置、工作区环境失效与项目文档 (Priority: P2)

**Goal**: 显式固定 `compaction-basic` 的 `retainTail: true`，同步标准预设测试快照，完善 `WorkspaceSelection` 环境变更失效，并更新项目文档

**Independent Test**: 运行 `tests/presets-patch.test.ts` 与 `tests/workspace.test.ts`，并通过 `pnpm format && pnpm run full-check`

### Tests for User Story 4

- [ ] T015 [P] [US4] 在 `tests/workspace.test.ts` 更新工作区测试桩为 `defaultEnvironmentId` 并新增 `environments` 表 `updated` / `deleted` 失效边界用例
- [ ] T016 [P] [US4] 同步 `tests/support/standard-preset.yml` 至 `dsh-v0.4.0-alpha.1` 的标准预设快照，并更新 `tests/presets-patch.test.ts` 校验 `compaction-basic` 显式配置 `retainTail: true`

### Implementation for User Story 4

- [ ] T017 [P] [US4] 在 `cordis.patch.yml` 的 `compaction-basic` 配置中显式设置 `retainTail: true`
- [ ] T018 [P] [US4] 按 `specs/110-upgrade-dsh-0-4/data-model.md` 在 `src/workspace.ts` 扩展 `WorkspaceSelection.invalidate()`，同时响应 `workspaces.deleted` 与 `environments` 的 `updated` / `deleted` 事件
- [ ] T019 [P] [US4] 更新 `docs/known-risks.md`（目标宿主版本 `0.4.0-alpha.1`、`meta-tools 0.2.2`、`remote:agentPresets`）与 `docs/development.md`（标准预设快照版本）

**Checkpoint**: 所有单测、预设快照与文档同步完成

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 质量门禁收口、测试合规审查与隔离实机全链路验证

- [ ] T020 审查新增与修改测试是否符合 `.specify/constitution.md` 原则 II（纯 Node 确定性、无假 DOM/静态文案测试）及 `.specify/constitution.md` 原则 V（公开引用）
- [ ] T021 执行 `pnpm format && pnpm run full-check` 确保格式化、类型检查、lint、源码单测、构建与产物测试全部退出码为 0
- [ ] T022 在隔离 `@deepseek-ai/dsh@0.4.0-alpha.1` 宿主执行完整实机测试（`.dsh/skills/real-device-test/scripts/setup-env.sh`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh`），验证 A1、B1-B4 与 C1-C5 全部通过后清理临时运行目录
- [ ] T023 在 `CHANGELOG.md` 记录本次升级变更条目并核对最终 git diff

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → Phase 3 (US1)**：必须先完成依赖与锁文件升级，才能进行后续基于 `0.4.0-alpha.1` 类型的源码编译与测试。
- **Phase 4 (US2)、Phase 5 (US3)、Phase 6 (US4)**：均依赖 US1 完成依赖安装；三者内部相互独立，可按顺序或并行推进。
- **Phase 7 (Polish)**：依赖 US1-US4 全部完成。

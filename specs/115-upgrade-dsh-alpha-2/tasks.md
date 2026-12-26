---

description: "Task list for upgrading dsh-plugin-lark-bridge to DSH 0.4.0-alpha.2"
---

# Tasks: 升级插件至 DSH 0.4.0-alpha.2

**Input**: Design documents from `specs/115-upgrade-dsh-alpha-2/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/host-compat.md`, `quickstart.md`

## Phase 1: Setup

**Purpose**: 核对当前工作区依赖基线与目标版本元数据

- [X] T001 核对 `package.json`、`pnpm-workspace.yaml` 与 `@deepseek-ai/dsh@0.4.0-alpha.2` 的直接及共享依赖基线

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 确认 `@deepseek-ai/dsh@0.4.0-alpha.2` 接口变更清单与标准预设一致性

- [X] T002 核对 `tests/support/standard-preset.yml`、`cordis.patch.yml` 与 `specs/115-upgrade-dsh-alpha-2/contracts/host-compat.md` 中的宿主契约清单

**Checkpoint**: 目标版本与契约基线确认完成，可按优先级推进各 User Story

---

## Phase 3: User Story 1 - 对齐 0.4.0-alpha.2 宿主依赖版本 (Priority: P1) 🎯 MVP

**Goal**: 将插件全部 `@deepseek-ai/dsh-*`、`cordis`、`cosmokit`、`schemastery` 与 `minimumReleaseAgeExclude` 升级对齐到 `0.4.0-alpha.2` 并完成锁文件安装

**Independent Test**: 运行 `pnpm test:code -- tests/dependency-versions.test.ts` 与 `pnpm peers check` 验证版本单一解析与排除列表完备

### Tests for User Story 1

- [X] T003 [US1] 核对并运行 `tests/dependency-versions.test.ts` 确认升级前基线门禁

### Implementation for User Story 1

- [X] T004 [US1] 更新 `package.json`：锁定全部 `@deepseek-ai/dsh-*` 为 `0.4.0-alpha.2`，并对齐 `@deepseek-ai/cordis`（`~4.2.2-alpha.4`）、`@deepseek-ai/cordis-plugin-{group,include,loader}`（`~1.2.2-alpha.4`）与 `@deepseek-ai/schemastery`（`~3.20.2-alpha.4`）
- [X] T005 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 并执行 `pnpm install` 生成 `pnpm-lock.yaml`
- [X] T006 [US1] 补齐 `pnpm-workspace.yaml` 中因 `0.4.0-alpha.2` 新增或变更版本的 `@deepseek-ai/*` 传递依赖条目，并验证 `tests/dependency-versions.test.ts`、`pnpm peers check` 与 `pnpm run typecheck` 通过

**Checkpoint**: 依赖升级与锁文件安装完成，类型检查与版本校验通过

---

## Phase 4: User Story 2 - 适配会话永久删除生命周期 (Priority: P1)

**Goal**: 监听 `workspace/session-deleted` 事件，即时以 `session_missing` 归档对应任务并投递带 `reason="session_missing"` 的通知块

**Independent Test**: 运行 `tests/archive-notices.test.ts`、`tests/lark-super-agent-blocks.test.ts`、`tests/lark-super-agent-service.test.ts`、`tests/lark-super-agent-index.test.ts` 与 `tests/managed-task-log.test.ts` 验证完整删除通知链路与边界

### Tests for User Story 2

- [X] T007 [P] [US2] 在 `tests/archive-notices.test.ts` 新增 `ArchiveNotice.reason` 读写兼容测试（缺省、`'session_archived'`、`'session_missing'` 与非法 `reason` 值过滤）
- [X] T008 [P] [US2] 在 `tests/lark-super-agent-blocks.test.ts` 新增 `taskSessionArchived` 的 `reason="session_missing"` 序列化、缺省兼容与 XML 转义测试
- [X] T009 [P] [US2] 在 `tests/lark-super-agent-service.test.ts` 新增 `SuperAgentService.notifyDeleted` 正常归档（`endReason: 'session_missing'` + 写入 `reason: 'session_missing'` 通知）、无任务/空工作区跳过、幂等重复调用与异常容错测试
- [X] T010 [P] [US2] 在 `tests/lark-super-agent-index.test.ts` 新增 `workspace/session-deleted` 多 ID 批量处理、非法载荷与空/非字符串元素过滤、异常拒绝记日志测试
- [X] T011 [P] [US2] 在 `tests/managed-task-log.test.ts` 新增 `reason: 'session_missing'` 通知在 `TaskLogInjector.build` 的注入、去重与清理测试

### Implementation for User Story 2

- [X] T012 [P] [US2] 依据 `specs/115-upgrade-dsh-alpha-2/data-model.md` 在 `src/lark-super-agent/archive-notices.ts` 为 `ArchiveNotice` 增加可选 `ArchiveNotice.reason`（`'session_archived' | 'session_missing'`），并在 `isNotice` 校验 `ArchiveNotice.id`、`ArchiveNotice.taskId`、`ArchiveNotice.sessionId`、`ArchiveNotice.time` 与 `ArchiveNotice.reason`
- [X] T013 [P] [US2] 在 `src/lark-super-agent/blocks.ts` 扩展 `taskSessionArchived` 支持可选 `reason` 字段，仅在 `reason === 'session_missing'` 时输出 `reason="session_missing"`
- [X] T014 [P] [US2] 依据 `specs/115-upgrade-dsh-alpha-2/data-model.md` 在 `src/lark-super-agent/api.ts` 为 `LarkSuperAgentService` 增加 `LarkSuperAgentService.notifyDeleted(sessionId: string): Promise<void>` 声明，并同步更新 `tests/sa-dispatch.test.ts`、`tests/sa-dispatch-notes.test.ts` 与 `tests/tool-schema.test.ts` 的服务 mock
- [X] T015 [US2] 在 `src/lark-super-agent/service.ts` 实现 `SuperAgentService.notifyDeleted`，复用意图以 `session_missing` 归档任务并追加带 `reason: 'session_missing'` 的 `ArchiveNotice`（依赖 T012、T014）
- [X] T016 [US2] 在 `src/lark-super-agent/managed/task-log-injector.ts` 透传 `notice.reason` 给 `taskSessionArchived`（依赖 T012、T013）
- [X] T017 [US2] 在 `src/lark-super-agent/managed/index.ts` 注册 `workspace/session-deleted` 事件监听，过滤并顺序调用 `service.notifyDeleted`（依赖 T014、T015）
- [X] T018 [P] [US2] 在 `src/sa-dispatch/prompt.ts` 补充 `task_session_archived` 携带 `reason="session_missing"` 表示会话已被永久删除且不可使用 `session_restore` 恢复的说明

**Checkpoint**: 会话永久删除事件处理与提示词引导完成，全部新增及已有单测通过

---

## Phase 5: User Story 3 - 对齐 NotifyCard 文本选区来源属性 (Priority: P2)

**Goal**: 在 `NotifyCard` 中直接向 `<MarkdownText>` 传入 `textInteractionSource` 并移除外层容器重复属性，使通知卡片复用宿主 `0.4.0-alpha.2` 的链接防拖拽与文件链接元数据选区能力

**Independent Test**: 通过前端类型检查与打包构建，并在隔离 `0.4.0-alpha.2` 宿主 GUI 验证页面交互与控制台零报错

### Tests for User Story 3

- [X] T019 [US3] 核对前端渲染与卡片逻辑测试 `tests/notify-node.test.ts` 与 `tests/notify-card-builder.test.ts`，确认不引入假 DOM 违例的前提下覆盖卡片数据链路

### Implementation for User Story 3

- [X] T020 [US3] 在 `src/client/notify-card.tsx` 移除 `.dsh-lark-notify-body` 上的 `data-text-interaction-source=""`，改为向 `<MarkdownText>` 传入 `textInteractionSource` 属性

**Checkpoint**: 前端 `NotifyCard` 编译与产物构建通过

---

## Phase 6: User Story 4 - 同步文档、已知风险与质量门禁 (Priority: P2)

**Goal**: 同步技术文档与变更日志至 `0.4.0-alpha.2`，并通过全量质量门禁与隔离实机测试

**Independent Test**: 执行 `pnpm format && pnpm run full-check` 与隔离 `@deepseek-ai/dsh@0.4.0-alpha.2` 实机全量测试全部通过

### Implementation for User Story 4

- [X] T021 [P] [US4] 更新 `docs/known-risks.md`（宿主版本 `0.4.0-alpha.2`、压缩策略变更、永久删除会话通知说明）、`docs/development.md`（标准预设快照版本 `0.4.0-alpha.2`）与 `docs/dispatch-signals.md`（补充 `workspace/session-deleted` 写入 `archive-notices.json` 路径）
- [X] T022 [P] [US4] 在 `CHANGELOG.md` 的 `## Unreleased` 下记录本次 `0.4.0-alpha.2` 升级与兼容修复条目

**Checkpoint**: 文档与变更记录同步完成

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 测试合规审查、全量质量门禁与隔离实机全链路验证

- [X] T023 审查全部新增与修改测试是否符合 `.specify/constitution.md` 原则 II（纯 Node 确定性、无假 DOM/静态文案测试）及原则 V（公开引用）
- [X] T024 执行 `pnpm format && pnpm run full-check` 验证格式化、类型检查、lint、源码单测、构建与产物测试全部退出码为 0
- [X] T025 在隔离 `@deepseek-ai/dsh@0.4.0-alpha.2` 宿主执行完整实机测试（`.dsh/skills/real-device-test/scripts/setup-env.sh`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh --clean`），验证 A1、B1–B4 与 C1–C5 全部通过

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → Phase 3 (US1)**：先完成依赖升级与锁文件安装，使后续基于 `0.4.0-alpha.2` 类型的构建与单测正常运行。
- **Phase 4 (US2)、Phase 5 (US3)、Phase 6 (US4)**：依赖 US1 完成；三者内部可独立推进，其中 US2 内测试任务（T007–T011）先于实现任务（T012–T018）。
- **Phase 7 (Polish)**：依赖 US1–US4 全部完成。

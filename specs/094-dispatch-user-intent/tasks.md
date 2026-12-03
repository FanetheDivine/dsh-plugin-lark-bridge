# Tasks: 调度会话识别用户意图与带前置条件的延迟指令

**Input**: Design documents from `/specs/094-dispatch-user-intent/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, quickstart.md

**Tests**: 本项目宪章要求同步更新单元测试，测试任务纳入对应阶段。

**Organization**: 按用户故事划分阶段，每个阶段对应一次独立提交。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无前置依赖）
- **[Story]**: 对应用户故事（US1、US2、US3）

## Phase 1: User Story 1 & User Story 2 - 调度提示词支持用户意图区分与延迟条件指令闭环 (Priority: P1) 🎯 MVP

**Goal**: 在 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task`、`## Handle reports` 与 `## Other messages from the service` 三处补充精确识别用户意图、禁止提前转发带前置条件指令、依托 `message-task-status.json` 持久化防漏发/防重发以及条件达成/失败/停止触发判断规则，不触碰其他条款与运行期代码逻辑。

**Independent Test**: 检查 `src/sa-dispatch/prompt.ts` 的三处修订符合 spec.md 的 FR-001 ~ FR-005，且既有 15 个 `##` 小节标题顺序与所有旧测试保持通过。

- [X] T001 [US1] [US2] 修订 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task`、`## Handle reports` 与 `## Other messages from the service` 三处规则，保留 15 个小节标题顺序与全部既有测试依赖的关键句 `src/sa-dispatch/prompt.ts`

**Checkpoint**: 提示词规则闭环落地，旧测试继续通过，准备提交本阶段 commit。

---

## Phase 2: User Story 3 - 单元测试、归属文档与变更记录同步 (Priority: P2)

**Goal**: 同步新增 `SA_DISPATCH_PROMPT` 延迟条件指令规则断言，更新 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`。

**Independent Test**: `pnpm test:code` 全部通过（含新增断言），两份归属文档与 `CHANGELOG.md` 描述和提示词一致且互不复述。

- [X] T002 [P] [US3] 在 `tests/sa-dispatch.test.ts` 新增延迟条件指令与意图区分断言用例，保留全部既有断言 `tests/sa-dispatch.test.ts`
- [X] T003 [P] [US3] 在 `docs/how-it-works.md` 同步调度会话消息意图分类、延迟条件指令记录与上报/失败核对机制 `docs/how-it-works.md`
- [X] T004 [P] [US3] 在 `docs/known-risks.md` 同步延迟条件指令判定与防漏发依赖提示词的风险说明 `docs/known-risks.md`
- [X] T005 [P] [US3] 在 `CHANGELOG.md` 的 `## Unreleased` 增加本次修复条目 `CHANGELOG.md`

**Checkpoint**: 单元测试与文档全部同步完成，准备提交本阶段 commit。

---

## Phase 3: Polish & 质量门禁

**Purpose**: 运行构建、格式化与完整质量门禁检查，验证 `dist/` 新鲜度与 `quickstart.md` 验收项。

- [X] T006 运行 `pnpm build`、`pnpm format && pnpm check` 验证构建、格式、类型、代码测试与打包回归测试全部通过，并核对 `git diff` 不含任何运行期代码逻辑改动 `specs/094-dispatch-user-intent/tasks.md`

---

## Phase 4: 追加需求 - 调度侧事实禁入清单与恢复/继续任务正文边界

**Goal**: 强化 `SA_DISPATCH_PROMPT` 禁止向任务会话注入 429/限流失败、用户中断/停止、调度侧等待等调度侧事实，给出恢复/重试/继续任务的正反例写法，并同步测试、文档、变更记录与质量门禁。

- [X] T007 强化 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 禁入清单、剥离调度前情要求与恢复/继续任务正反例，以及 `## Other messages from the service` 的 `task_session_failure` 重试正文边界 `src/sa-dispatch/prompt.ts`
- [X] T008 [P] 同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md`、`specs/094-dispatch-user-intent/spec.md` 并通过 `pnpm format && pnpm build && pnpm check` `tests/sa-dispatch.test.ts`

---

## Dependencies & Execution Order

- **Phase 1 (T001)**: 无前置依赖，直接修改 `src/sa-dispatch/prompt.ts`。
- **Phase 2 (T002–T005)**: 依赖 Phase 1 完成；四个任务操作不同文件，可并行执行。
- **Phase 3 (T006)**: 依赖 Phase 1 与 Phase 2 完成。

## Implementation Strategy

1. 完成 Phase 1（T001）并提交对应 commit。
2. 并行完成 Phase 2（T002–T005）并提交对应 commit。
3. 完成 Phase 3（T006）并提交对应 commit，验证全量检查与 diff 范围。

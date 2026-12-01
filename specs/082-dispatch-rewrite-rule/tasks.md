---
description: "任务列表：调度会话转发用户消息的重写边界"
---

# Tasks: 调度会话转发用户消息的重写边界

**Input**: Design documents from `specs/082-dispatch-rewrite-rule/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、quickstart.md

**Tests**: spec FR-005 要求同步更新测试断言，包含测试任务。

**Organization**: 按用户故事分组。每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无依赖）
- **[Story]**: 所属用户故事（US1、US2）
- 描述包含确切文件路径

## Phase 1: Setup

**Purpose**: worktree 与规格/计划已就绪，无需额外初始化。

---

## Phase 2: User Story 1 - 转发用户消息时允许适当重写但守住内容与范围边界 (Priority: P1) 🎯 MVP

**Goal**: 在 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节补充转发用户消息的重写边界规则（允许适当重写，禁止添加用户未描述的内容，禁止扩充用户提问或请求的范围），并同步构建产物。

**Independent Test**: 检查 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节包含新增规则条目，且保留既有条目。

- [X] T001 [US1] 在 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节新增条目 `- You may rewrite a user message for clarity when forwarding it, but never add anything the user did not describe and never widen the scope of the user's question or request.` 并运行 `pnpm build` 同步产物 src/sa-dispatch/prompt.ts

---

## Phase 3: User Story 2 - 测试与文档同步反映重写边界规则 (Priority: P2)

**Goal**: 在 `tests/sa-dispatch.test.ts` 新增断言覆盖重写边界规则，并同步更新 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`。

**Independent Test**: 运行 `pnpm test:code` 验证新增断言与既有断言全部通过；检查文档描述与提示词一致。

- [ ] T002 [P] [US2] 在 `tests/sa-dispatch.test.ts` 新增测试断言，验证 `section('Add messages to a task')` 含 `rewrite a user message for clarity when forwarding it`、`never add anything the user did not describe` 与 `never widen the scope of the user's question or request` tests/sa-dispatch.test.ts
- [ ] T003 [P] [US2] 在 `docs/how-it-works.md` 的「调度服务与预设叠加」小节补充转发用户消息时允许适当重写、不得添加用户未描述内容、不得扩充用户提问范围的说明 docs/how-it-works.md
- [ ] T004 [P] [US2] 在 `docs/known-risks.md` 的「被管理会话与调度消息」小节补充转发消息重写边界靠调度模型遵守提示词、插件不做运行期文本比对的说明 docs/known-risks.md
- [ ] T005 [P] [US2] 在 `CHANGELOG.md` 的 `## Unreleased` 下补充本次调度提示词转发重写边界规则条目 CHANGELOG.md

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: 运行格式化与全量质量门禁校验。

- [ ] T006 运行 `pnpm format && pnpm check` 验证代码格式、类型、单元测试与打包测试全部通过 specs/082-dispatch-rewrite-rule/tasks.md

---

## Dependencies & Execution Order

- **Phase 2 (US1)**: T001 先执行，更新提示词与 `dist/` 构建产物。
- **Phase 3 (US2)**: T002、T003、T004、T005 位于不同文件，互不依赖，可在 T001 完成后并行执行。
- **Phase 4 (Polish)**: T006 在 T002–T005 完成后执行。

## Parallel Example: User Story 2

```bash
Task: "在 tests/sa-dispatch.test.ts 新增测试断言"
Task: "在 docs/how-it-works.md 补充转发重写边界说明"
Task: "在 docs/known-risks.md 补充风险说明"
Task: "在 CHANGELOG.md 补充 Unreleased 条目"
```

## Implementation Strategy

- **MVP First**: 先完成 Phase 2 (US1)，落地提示词规则与构建产物并提交。
- **Incremental Delivery**: 完成 Phase 3 (US2) 补齐测试、文档与 CHANGELOG 并提交，最后在 Phase 4 完成门禁校验与收尾提交。

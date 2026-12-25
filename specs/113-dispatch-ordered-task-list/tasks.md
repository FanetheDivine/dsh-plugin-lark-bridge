# Tasks: 调度会话列举任务始终使用有序列表

**Input**: Design documents from `/specs/113-dispatch-ordered-task-list/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

**Organization**: 仅包含 1 个 User Story（P1）及收尾验证阶段；遵循 `.specify/constitution.md` 原则 II，不新增提示词原文断言测试，通过既有提示词结构/注册测试与 `pnpm format && pnpm run full-check` 验证。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 确认当前提示词小节与现有测试基准状态

- [X] T001 检查 `src/sa-dispatch/prompt.ts` 的 `## Reply style` 小节与 `tests/sa-dispatch.test.ts` 现有提示词断言范围（已完成于研究阶段）

---

## Phase 2: User Story 1 - 调度会话列举任务时固定使用有序列表 (Priority: P1) 🎯 MVP

**Goal**: 让 `SA_DISPATCH_PROMPT` 规定调度会话在向用户列举任务时始终使用有序列表，并同步归属文档。

**Independent Test**: 核查 `src/sa-dispatch/prompt.ts`、`docs/how-it-works.md` 与 `CHANGELOG.md` 内容一致，且 `pnpm format && pnpm run full-check` 退出码为 `0`。

### Implementation for User Story 1

- [X] T002 [US1] 在 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT` `## Reply style` 小节新增规则，要求向用户列举任务时总是使用有序列表（`1., 2., 3., ...`），保持既有 `"<title> (<task id>)"` 规则与 15 个小节不变
- [X] T003 [P] [US1] 在 `docs/how-it-works.md` 的「调度服务与预设叠加」小节补充调度会话列举任务总是使用有序列表的说明
- [X] T004 [P] [US1] 在 `CHANGELOG.md` 的 `## Unreleased` 新增本次提示词变更条目

**Checkpoint**: 提示词规则、归属文档与变更记录均已更新完毕

---

## Phase 3: Polish & Cross-Cutting Concerns

**Purpose**: 宪章合规审查与交付门禁验证

- [ ] T005 运行 `pnpm format && pnpm run full-check` 验证类型检查、lint、源码单测、tsdown 构建与全量产物测试全部通过（退出码 `0`）
- [ ] T006 按 `specs/113-dispatch-ordered-task-list/quickstart.md` 核对变更文件与 `git diff`，确认无遗漏或偏离并提交收尾

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 已完成。
- **User Story 1 (Phase 2)**: T002、T003、T004 分别修改不同文件，可并行执行。
- **Polish (Phase 3)**: T005 依赖 T002–T004 完成；T006 在 T005 通过后完成。

### Implementation Strategy

- 本次为单一 P1 Story 变更，直接完成 Phase 2 的提示词与文档更新后运行 Phase 3 全量门禁即可交付。

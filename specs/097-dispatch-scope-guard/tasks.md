---
description: "Task list for preventing dispatch session task scope inflation"
---

# Tasks: 防止调度会话扩大化用户任务

**Input**: Design documents from `specs/097-dispatch-scope-guard/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Waived), `research.md`, `data-model.md`, `quickstart.md`

**Organization**: 按用户故事与交付阶段分组；`AGENTS.md` 规定每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行任务（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`）

---

## Phase 1: User Story 1 & 2 - 收紧调度提示词并补充四类正反例 (Priority: P1) 🎯 MVP

**Goal**: 在 `SA_DISPATCH_PROMPT` 的 `## Start a task` 与 `## Add messages to a task` 中明确「只写用户原话 + 任务运行必需事实（路径、环境、链接）」、缺失子范围按原话直派不补全、收紧既有重写许可为最小化清晰整理，并补充动作升级、范围外扩、擅自加验收清单、过度扩写结构四类脱敏通用英文 `Good` / `Bad` 正反例。

**Independent Test**: 运行 `pnpm test:code tests/sa-dispatch.test.ts`，确认 15 个小节标题顺序、既有核心断言及全部新增反扩大化与四类正反例断言均通过。

### Implementation & Tests

- [X] T001 [US1] 更新 `src/sa-dispatch/prompt.ts` 的 `## Start a task` 小节：明确首条 `prompt` 只能包含用户原话与任务运行必需事实（路径、环境、链接），且用户未指明子范围时不猜测、不枚举、不补全清单，直接按原话派发
- [X] T002 [US2] 更新 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节：统一约束 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message` 只含用户原话与必需事实（路径、环境、链接）；收紧重写许可为默认保留原话与最小化清晰整理；补充动作升级、范围外扩、擅自加验收清单、过度扩写结构四类脱敏通用英文 `Good` / `Bad` 正反例
- [X] T003 [US1] [US2] 更新 `tests/sa-dispatch.test.ts`：调整原转发重写断言以匹配收紧后的规则，新增断言覆盖 `## Start a task` 首条 prompt 边界、不补全子范围规则、「用户原话 + 必需事实（路径、环境、链接）」硬约束及四类正反例，保留其余全部既有断言
- [X] T004 [US1] [US2] 运行 `pnpm test:code tests/sa-dispatch.test.ts` 验证全部用例通过

**Checkpoint**: 提示词修改与单元测试完整闭环并单独提交。

---

## Phase 2: User Story 3 - 归属文档、变更记录与质量门禁 (Priority: P2)

**Goal**: 同步归属文档与 `CHANGELOG.md`，并完成全量格式化、类型检查、lint、源码测试、打包构建与产物测试。

**Independent Test**: 运行 `pnpm format && pnpm full-check` 退出码为 0，查阅 `docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 与源码一致。

### Implementation & Verification

- [X] T005 [P] [US3] 更新 `docs/how-it-works.md` 第 258 行：同步调度会话写入任务会话文本只含用户原话与必需事实（路径、环境、链接）、缺失子范围按原话派发、仅做最小化清晰整理与四类防扩大化规则说明
- [X] T006 [P] [US3] 更新 `docs/known-risks.md` 第 173 行与第 196 行：同步提示词防扩大化与缺失子范围直派依赖模型遵守的边界风险说明
- [X] T007 [P] [US3] 更新 `CHANGELOG.md`：在 `## Unreleased` 下补充本次防扩大化提示词修复条目
- [X] T008 [US3] 运行 `pnpm format && pnpm full-check`（涵盖 `typecheck`、`lint`、`test:code`、`build` 与 `test:dist`），验证全部检查零错误通过

**Checkpoint**: 归属文档、变更记录与全量门禁全部通过，提交收尾 commit（连同 Spec Kit 文档）。

---

## Dependencies & Execution Order

- Phase 1（T001 → T002 → T003 → T004）顺序修改同一源码与测试文件，完成后形成第 1 个 commit。
- Phase 2（T005、T006、T007 可并行 → T008 汇总校验）依赖 Phase 1 完成，完成后形成第 2 个 commit。

## Notes

- 不修改任何运行期逻辑代码、不新增工具、不改变 `SA_DISPATCH_PROMPT` 既有 15 个 `##` 小节标题顺序。
- 四类正反例全部采用脱敏通用英文，不引入内部项目或私有服务名。

---
description: "Task list for stripping dispatch metadata, rewriting colloquial requests, and preserving forwarded message ids"
---

# Tasks: 调度会话派发消息剥离元信息与重写口语化请求

**Input**: Design documents from `specs/099-rewrite-dispatch-message/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Waived), `research.md`, `data-model.md`, `quickstart.md`

**Organization**: 按用户故事与交付阶段分组；`AGENTS.md` 规定每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行任务（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`、`US4`）

---

## Phase 1: User Story 1, 2 & 3 - 调度提示词修订与单元测试 (Priority: P1) 🎯 MVP

**Goal**: 在 `SA_DISPATCH_PROMPT` 的 `## Start a task` 与 `## Add messages to a task` 中清除原样透传措辞，落实完整调度元信息必删清单、口语化重写规则、转发对话背景提炼与 `<forwarded_messages>` 原始飞书 `message_id` 保留规则，保留既有四类反扩大化正反例并新增「元信息剥离 + 口语重写」双反例对照示例；同步更新 `tests/sa-dispatch.test.ts`。

**Independent Test**: 运行 `pnpm test:code tests/sa-dispatch.test.ts`，确认 15 个小节标题顺序、既有核心断言、新增规则断言以及无残留原样透传措辞的负向断言全部通过。

### Implementation & Tests

- [X] T001 [US1] [US2] [US3] 更新 `src/sa-dispatch/prompt.ts` 的 `## Start a task` 小节：将首条 `prompt` 规则调整为剥离调度元信息、将口语表达重写为清晰任务指令并保留必需事实（路径、环境、链接与转发消息记录的原始飞书 `message_id`），在用户未指明子范围时重写清晰度并保持子范围留白交由任务会话确认
- [X] T002 [US1] [US2] [US3] 更新 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节：清除「保留用户原话 / 原样透传」措辞；明确列出必删调度元信息清单（任务类型、目标工作区名与建单词、模型/预设/推理等级指定、目标任务名/id、纯转述词）；要求重写口语化/碎片化/人称错位表达并保留精确实体标识与原范围边界；单列转发对话背景提炼与 `<forwarded_messages>` 原始飞书 `message_id` 保留规则；保留四类反扩大化正反例并新增「元信息剥离 + 口语重写」双反例对照示例
- [X] T003 [US1] [US2] [US3] 更新 `tests/sa-dispatch.test.ts`：调整原话透传旧断言，新增断言覆盖调度元信息必删清单、口语重写规则、转发对话背景与原始飞书 `message_id` 保留、双反例对照示例与无残留冲突措辞的负向断言，并保留其余全部既有断言
- [X] T004 [US1] [US2] [US3] 运行 `pnpm test:code tests/sa-dispatch.test.ts` 验证全部用例通过

**Checkpoint**: 提示词修改与单元测试完整闭环，提交 Phase 1 commit。

---

## Phase 2: User Story 4 - 归属文档、变更记录与全量质量门禁 (Priority: P2)

**Goal**: 同步更新 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，并完成全量格式化、类型检查、lint、源码测试、构建与产物测试。

**Independent Test**: 运行 `pnpm format && pnpm full-check` 退出码为 0，查阅 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 确认与源码一致。

### Implementation & Verification

- [X] T005 [P] [US4] 更新 `docs/how-it-works.md` 第 258 行：同步调度会话写入任务文本时剥离调度元信息、重写口语化表达为清晰任务指令、保留必需事实与转发多条消息的原始飞书 `message_id`、整理转发背景以及严守范围边界的说明
- [X] T006 [P] [US4] 更新 `docs/known-risks.md` 第 173 行与第 196 行：同步元信息剥离、口语重写、转发消息 `message_id` 保留与范围边界依赖模型遵守提示词的风险说明
- [X] T007 [P] [US4] 更新 `CHANGELOG.md`：新增 `## Unreleased` 小节并补充本次修复条目
- [X] T008 [US4] 运行 `pnpm format && pnpm full-check`（涵盖 `typecheck`、`lint`、`test:code`、`build` 与 `test:dist`），验证全部检查零错误通过

**Checkpoint**: 归属文档、变更记录与全量门禁全部通过，提交 Phase 2 commit（连同 Spec Kit 文档）。

---

## Dependencies & Execution Order

- Phase 1（T001 → T002 → T003 → T004）顺序修改源码与测试，完成后形成第 1 个 commit。
- Phase 2（T005、T006、T007 可并行 → T008 汇总校验）依赖 Phase 1 完成，完成后形成第 2 个 commit。

## Notes

- 不修改任何运行期代码逻辑、不新增工具、不改变 `SA_DISPATCH_PROMPT` 既有 15 个 `##` 小节标题顺序。
- 全部提示词、正反例、测试与文档使用脱敏通用表述，不含内部人名、私有项目名或私有 URL。

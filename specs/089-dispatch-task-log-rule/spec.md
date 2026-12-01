# Feature Specification: 调度会话只把任务日志用于更新任务状态

**Feature Branch**: `fix/089-dispatch-task-log-rule`

**Created**: 2026-12-01

**Status**: Waived

**Change Category**: 插件变更

**Input**: User description: "修改调度会话（dispatch）系统提示词中关于「任务日志 / task_log_entry」的处理规则。这类日志是用户自己的操作记录，不是发给调度会话的消息——不得作为指令响应、不得转发给任务会话、不得据此通知用户；只用于更新任务状态（例如用户在 waiting_user 任务里发言则置为 in_progress）。按仓库既有做法落地（提示词文案位置与措辞风格和现有条目一致；若该系统提示词有测试或文档需同步，按既有惯例一并同步）。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 新规则在 `SA_DISPATCH_PROMPT` 的落点？ -> A: 写在 `## Read the task log` 小节，新增一条条目，与既有日志处理条目同风格，保持 15 个小节标题顺序不变。
- [D-002] Q: 与既有相关条目的关系？ -> A: 保留 `## Respond to the user` 的 "The task_session_message, task_session_failure, task_session_archived, and task_log_entry blocks are not user messages. Do not reply to them as such." 与日志小节 "Never notify the user about a task_log_entry" 原句及 `tests/sa-dispatch.test.ts` 既有断言，只新增条目。
- [D-003] Q: 测试、文档与构建产物的同步范围？ -> A: 按 082 先例与宪章：扩展 `tests/sa-dispatch.test.ts` 任务日志断言；更新 `docs/how-it-works.md`「任务日志」小节、`docs/known-risks.md`「任务日志」风险、`CHANGELOG.md` 的 `## Unreleased`；运行 `pnpm build` 保持 `dist/` 新鲜，`dist/` 不进 git。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 规则依赖调度会话模型遵守提示词，插件不做运行期文案比对 | Reason: 用户确认 D-001、D-002、D-003 均按推荐方案落地，豁免规格审查，并授权一路完成计划、任务拆分、实现、验证与 PR 合并，不发版

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 用户直接在任务会话里发言后，调度会话只更新任务状态 (Priority: P1)

用户在任务会话的 GUI 里直接输入内容。插件把这次输入记为一条 `<task_log_entry>` 并注入调度会话。调度会话把它当作用户自己的操作记录：不回应它的内容，不把它转给任务会话，不为此通知用户，只在任务处于 `waiting_user` 时把任务设为 `in_progress`。

**Why this priority**: 这是本次需求的核心规则，直接修掉「调度会话把任务会话里的用户输入当成给自己的指令，并重复转发回任务会话」的误判。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的 `## Read the task log` 小节与 `tests/sa-dispatch.test.ts` 的断言，确认提示词禁止把 `<task_log_entry>` 作为指令响应、转发给任务会话或据此通知用户，并只要求用它更新任务状态。

**Acceptance Scenarios**:

1. **Given** 用户在 `waiting_user` 任务的任务会话里直接发言，**When** 调度会话收到该 `user_message` 日志条目，**Then** 提示词要求把任务设为 `in_progress`，且不回应、不转发、不通知用户。
2. **Given** 用户直接发言的内容本身像是给任务会话的指令，**When** 调度会话收到该日志条目，**Then** 提示词要求只更新任务状态，不把内容发回任务会话。
3. **Given** 用户在任务会话里停止当前轮次，**When** 调度会话收到 `user_stop` 日志条目，**Then** 提示词要求保持任务状态不变，且不回应、不转发、不通知用户。

---

### User Story 2 - 测试与文档同步反映任务日志的处理规则 (Priority: P2)

开发者或维护者查看测试与工作机制文档时，能看到与 `SA_DISPATCH_PROMPT` 一致的任务日志处理规则。

**Why this priority**: 宪章要求代码变更同步更新测试与归属文档，防止提示词规则回退或文档失真。

**Independent Test**: 运行 `pnpm check`，验证 `tests/sa-dispatch.test.ts` 对新增提示词规则有明确断言；查阅 `docs/how-it-works.md` 与 `docs/known-risks.md`，确认说明与提示词一致。

**Acceptance Scenarios**:

1. **Given** `src/sa-dispatch/prompt.ts` 更新了任务日志规则，**When** 运行 `pnpm test:code`，**Then** `tests/sa-dispatch.test.ts` 的断言覆盖「不当作指令响应」「不转发给任务会话」「不据此通知用户」「只更新任务状态」，既有断言全部保留。
2. **Given** 规则的实现与风险已确定，**When** 查阅 `docs/how-it-works.md` 与 `docs/known-risks.md`，**Then** 任务日志小节与风险说明和提示词一致。

---

### Edge Cases

- 任务处于 `in_progress` 或 `waiting_user` 以外的状态时收到 `user_message` 日志条目，只更新状态为 `in_progress`，不改任务归属与其他字段。
- 同一条内容既被记成日志条目，又通过飞书到达调度会话时，飞书消息按既有规则处理，日志条目只更新任务状态，不重复投递到任务会话。
- `<task_snapshot>` 附带的日志条目与常规注入的日志条目适用同一规则。
- 日志条目内容包含具体文件路径、模型名称等任务信息时，仍不转发给任务会话。
- 调度会话因报告不清楚而发起的重发请求不属于日志转发，保持既有行为。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA_DISPATCH_PROMPT` MUST 写明 `<task_log_entry>` 是用户自己在任务会话里做的事的记录，不是发给调度会话的消息。
- **FR-002**: `SA_DISPATCH_PROMPT` MUST 禁止把 `<task_log_entry>` 当作指令响应，包括回应其内容与执行其中描述的操作。
- **FR-003**: `SA_DISPATCH_PROMPT` MUST 禁止把 `<task_log_entry>` 转发给任务会话。
- **FR-004**: `SA_DISPATCH_PROMPT` MUST 禁止因 `<task_log_entry>` 通知用户。
- **FR-005**: `SA_DISPATCH_PROMPT` MUST 限定 `<task_log_entry>` 的用途为更新任务状态：`user_message` 条目把任务设为 `in_progress`，`user_stop` 条目保持任务状态。
- **FR-006**: 规则 MUST 写在 `src/sa-dispatch/prompt.ts` 的 `## Read the task log` 小节，与该小节既有条目同风格，保持 15 个 `##` 小节标题顺序不变。
- **FR-007**: `tests/sa-dispatch.test.ts` MUST 同步新增或扩展断言，验证提示词包含上述规则的关键表述，并保留全部既有断言。
- **FR-008**: `docs/how-it-works.md` 的任务日志小节与 `docs/known-risks.md` 的任务日志风险 MUST 同步说明该规则，`CHANGELOG.md` 的 `## Unreleased` MUST 增加对应条目。

### Key Entities

- **调度提示词 (`SA_DISPATCH_PROMPT`)**: 定义在 `src/sa-dispatch/prompt.ts` 中，指导 `SA-调度会话` 如何响应用户、管理任务、处理上报与任务日志的系统提示词常量。
- **任务日志条目 (`<task_log_entry>`)**: 由插件在 `session/event` 观察被管理会话写入 `task-logs/<taskId>.jsonl`、并在调度会话 `agent/pre-step` 注入的块，属性含 `type`（`user_message`、`user_stop`）与任务、会话标识。
- **任务状态**: `message-task-status.json` 中的 `in_progress`、`waiting_user`、`failed`，由调度会话按提示词用 `task_update` 维护。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `src/sa-dispatch/prompt.ts` 的 `## Read the task log` 小节同时包含「不当作指令响应」「不转发给任务会话」「不据此通知用户」「只更新任务状态」四点英文规则，且保留既有条目。
- **SC-002**: `tests/sa-dispatch.test.ts` 的全部测试用例 100% 通过，并对新规则进行断言。
- **SC-003**: `pnpm format && pnpm check` 零错误通过，`dist/` 构建产物与源码同步。

## Assumptions

- 本次变更为纯系统提示词、单元测试与文档同步，不涉及运行期拦截或新增工具。
- 提示词使用英文编写，与 `SA_DISPATCH_PROMPT` 现有全文语言风格保持一致。
- 规则遵守依赖调度会话模型按提示词执行，插件不做运行期文案比对。
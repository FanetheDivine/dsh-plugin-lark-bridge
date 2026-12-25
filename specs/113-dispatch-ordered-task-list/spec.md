# Feature Specification: 调度会话列举任务始终使用有序列表

**Feature Branch**: `feat/113-dispatch-ordered-task-list`

**Created**: 2026-12-25

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "修改调度会话的系统提示词：在列举任务时总是使用有序列表。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 调度会话列举任务时固定使用有序列表 (Priority: P1)

用户在飞书中向 `SA-调度会话` 查询任务列表或任务状态，或调度会话因任务指代不明确需要列出候选任务供用户选择，以及需要列出待建任务等场景时，调度会话的回复在任何列举任务的场合都使用有序列表输出每一项任务，并继续按 `<title> (<task id>)` 格式标识任务。

**Why this priority**: 飞书远程交互常需引用列表中的某一项任务继续指令或确认，有序列表为每项任务提供稳定编号，方便用户直接按序号指代并提升阅读清晰度。

**Independent Test**: 检查 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT` 提示词规则、`docs/how-it-works.md` 归属文档与 `pnpm format && pnpm run full-check` 构建产物输出，确认提示词注册生效且既有 15 个小节与规则完整。 `[Unit: N/A — 提示词静态约束；遵循原则 II 不新增提示词原文断言，由既有注册与全量产物门禁验证]`

**Acceptance Scenarios**:

1. **Given** `SA_DISPATCH_PROMPT` 的 `## Reply style` 小节生效，**When** 调度会话在回复用户时列举多个任务（例如查询任务状态、汇总任务或澄清模糊任务），**Then** 系统提示词要求始终使用有序列表呈现任务列表，每项沿用 `"<title> (<task id>)"` 形式。 `[Unit: N/A — 提示词指令规则，遵循原则 II 禁止测试提示词原文]`
2. **Given** 调度会话仅需列举单个任务，**When** 该回复属于列举任务场景，**Then** 系统提示词同样要求使用有序列表输出，不退化为无序列表或行内散文列举。 `[Unit: N/A — 提示词指令规则，遵循原则 II 禁止测试提示词原文]`
3. **Given** `src/sa-dispatch/index.ts` 将 `SA_DISPATCH_PROMPT` 注册到 `sa-dispatch:instructions` 段，**When** 运行 `pnpm format && pnpm run full-check`，**Then** `tests/sa-dispatch.test.ts` 既有小节结构与注册测试通过，且构建产物与文档同步一致。 `[Unit: Function I/O]`

---

### Edge Cases

- 列举任务同时包含已存在任务与 `pending_task` 待建任务时，均按有序列表呈现；已存在任务使用 `<title> (<task id>)` 形式，待建任务标注其标题或关键信息。
- 仅有 1 个任务需要列举时，依然以 `1. ...` 的有序列表格式输出。
- 仅在句中提及单个任务（例如汇报派发结果或该任务提问），仍按既有 `<title> (<task id>)` 与 `task_id` 前缀规则处理，不强行改为列表。
- 模型输出格式依赖系统提示词约束，插件运行期不对通知文本做列表格式校验。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `src/sa-dispatch/prompt.ts` 中的 `SA_DISPATCH_PROMPT` MUST 在 `## Reply style` 小节增加规则，要求调度会话向用户列举任务时始终使用有序列表。
- **FR-002**: 该规则 MUST 与既有任务提及格式 `<title> (<task id>)`、仅给结论、保持简短等规则兼容，且不改变 `SA_DISPATCH_PROMPT` 的 15 个 `##` 小节标题与顺序。
- **FR-003**: 修改范围 MUST 限于调度会话系统提示词与对应归属文档，不改动 `src/reminder.ts` 的通用桥接提醒，也不新增违反宪章原则 II 的提示词原文单元测试。
- **FR-004**: `docs/how-it-works.md` 中对 `SA-调度会话` 提示词的说明 MUST 同步记录「列举任务时始终使用有序列表」的规则。

### Key Entities

- **调度提示词 (`SA_DISPATCH_PROMPT`)**: `src/sa-dispatch/prompt.ts` 导出的常量，通过 `src/sa-dispatch/index.ts` 注册为 `SA-调度会话` 预设的 `sa-dispatch:instructions` 系统提示词段。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `SA_DISPATCH_PROMPT` 在 `## Reply style` 中明确包含「列举任务时总是使用有序列表」规则，且全部 15 个既有小节保持原有结构。
- **SC-002**: `docs/how-it-works.md` 准确同步该提示词规则。
- **SC-003**: `pnpm format && pnpm run full-check` 退出码为 `0`，覆盖类型检查、lint、源码单元测试、构建与全量产物测试。

## Assumptions

- 「调度会话的系统提示词」特指 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`，不涉及面向所有桥接会话的 `src/reminder.ts`。
- 提示词继续沿用全英文祈使句风格编写。
- 本次不修改插件运行期代码或前端界面，依据宪章原则 II 无需执行隔离实机测试。

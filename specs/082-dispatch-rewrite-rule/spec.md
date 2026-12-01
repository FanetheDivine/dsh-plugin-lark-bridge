# Feature Specification: 调度会话转发用户消息的重写边界

**Feature Branch**: `feat/082-dispatch-rewrite-rule`

**Created**: 2026-12-01

**Status**: Waived

**Change Category**: 插件变更

**Input**: User description: "给调度会话（dispatch）的系统提示词加一条规则：要求调度会话转发用户消息时，可以适当重写，但不得添加用户没描述的东西，不得扩充用户提问的范围。按仓库既有做法落地（系统提示词文案位置、措辞风格与现有条目一致；若该系统提示词有测试或文档需同步，按既有惯例一并同步）。完成后 send_report。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 新规则在 `SA_DISPATCH_PROMPT` 的落点与适用范围是什么？ -> A: 放在 `## Add messages to a task` 小节下，与现有写入约束同口径覆盖 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message`。
- [D-002] Q: 如何与 `## Add messages to a task` 现有的 `"The user's own words pass through as they are"` 条目协调？ -> A: 新增转发重写边界条目（允许为表达清晰而适当重写用户消息，禁止添加用户未描述的内容，禁止扩充用户提问的范围），同时保留原句与 `tests/sa-dispatch.test.ts` 的既有断言。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 规则依赖调度会话模型遵守提示词，插件不做运行期文本比对 | Reason: 用户确认 D-001、D-002 均按推荐方案 A 落地，并授权按 Waive 一路完成计划、任务拆分、实现、测试与文档同步

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 转发用户消息时允许适当重写但守住内容与范围边界 (Priority: P1)

用户在飞书中发送任务指令、补充说明或提问，调度会话将其转发给任务会话并记入任务台账。调度会话可以为了语句通顺或指代清晰做适当重写，但转发内容只包含用户实际描述的事项，问题与请求的范围与用户原话一致。

**Why this priority**: 这是本次需求的核心规则，直接约束调度会话向任务会话转发消息时的改写边界。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节与单元测试断言，确认提示词明确规定转发用户消息时允许适当重写，同时禁止添加用户未描述的内容、禁止扩充用户提问的范围。

**Acceptance Scenarios**:

1. **Given** 用户发送一条口语化或简略的任务指令，**When** 调度会话通过 `session_create` 或 `session_send` 转发给任务会话并用 `task_update` 记录，**Then** 提示词允许调度会话适当重写语句，且要求只保留用户描述过的内容。
2. **Given** 用户向任务会话提出一个具体问题或局部修改要求，**When** 调度会话转发该消息，**Then** 提示词禁止调度会话自行补充用户未提及的要求或扩大用户提问的范围。

---

### User Story 2 - 测试与文档同步反映重写边界规则 (Priority: P2)

开发者或维护者查看测试与工作机制文档时，能够看到与 `SA_DISPATCH_PROMPT` 一致的转发重写边界说明与测试断言。

**Why this priority**: 宪章要求代码变更同步更新测试与归属文档，防止提示词规则回退或文档失真。

**Independent Test**: 运行 `pnpm check`，验证 `tests/sa-dispatch.test.ts` 对新增提示词规则有明确断言，且 `docs/how-it-works.md` 的描述与提示词一致。

**Acceptance Scenarios**:

1. **Given** `src/sa-dispatch/prompt.ts` 更新了转发重写规则，**When** 运行 `pnpm test:code`，**Then** `tests/sa-dispatch.test.ts` 中的提示词断言覆盖「允许适当重写」「不添加用户未描述的内容」「不扩充用户提问范围」，且保留既有断言。
2. **Given** 提示词规则已落地，**When** 查阅 `docs/how-it-works.md`，**Then** 调度会话转发消息的机制说明与提示词保持一致。

---

### Edge Cases

- 用户原话中包含具体文件路径、模型名称或工作区路径时，调度会话保留这些用户明确给出的信息，不因重写或元信息过滤而丢失。
- 调度会话因报告不清楚而主动发起的单次重发请求（resend request）属于固定机制动作，按既有规则只要求任务会话重发状态与待确认点。
- 给调度会话自身的备注（note meant for you）不调用 `session_send` 转发，记录到 `task_update add_message` 时同样遵守不添加未描述内容、不扩充范围的边界。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节 MUST 包含转发用户消息的重写规则：允许调度会话在转发用户消息时适当重写。
- **FR-002**: `SA_DISPATCH_PROMPT` MUST 禁止调度会话在转发用户消息时添加用户未描述的内容。
- **FR-003**: `SA_DISPATCH_PROMPT` MUST 禁止调度会话在转发用户消息时扩充用户提问的范围。
- **FR-004**: 该规则 MUST 适用 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message`，并与 `src/sa-dispatch/prompt.ts` 既有小节结构、英文祈使句风格及现有条目保持一致，保留 `"The user's own words pass through as they are"` 原句。
- **FR-005**: `tests/sa-dispatch.test.ts` MUST 同步新增或扩展断言，验证提示词包含该转发重写规则的关键表述，并保留全部既有断言。
- **FR-006**: `docs/how-it-works.md` MUST 同步更新调度会话向任务会话写入消息的规则说明。

### Key Entities

- **调度提示词 (`SA_DISPATCH_PROMPT`)**: 定义在 `src/sa-dispatch/prompt.ts` 中，指导 `SA-调度会话` 如何响应用户、管理任务和转发消息的系统提示词常量。
- **转发消息 (`prompt` / `text` / `add_message`)**: 调度会话根据用户消息写入 `session_create`、`session_send` 与 `task_update` 的文本内容。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节包含允许适当重写、禁止添加用户未描述内容、禁止扩充用户提问范围的英文规则条目，且保留既有条目。
- **SC-002**: `tests/sa-dispatch.test.ts` 的全部测试用例 100% 通过，并对新规则进行断言。
- **SC-003**: `pnpm format && pnpm check` 零错误通过。

## Assumptions

- 本次变更为纯系统提示词、单元测试与文档同步，不涉及运行期代码逻辑拦截或新增 API。
- 提示词使用英文编写，与 `SA_DISPATCH_PROMPT` 现有全文语言风格保持一致。

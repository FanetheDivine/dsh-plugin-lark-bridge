# Feature Specification: 调度会话识别用户意图与带前置条件的延迟指令

**Feature Branch**: `fix/094-dispatch-user-intent`

**Created**: 2026-12-03

**Status**: Waived

**Change Category**: 缺陷修复

**Input**: User description: "调度会话把一条带时间前置条件的指令提前转发给了任务会话。用户原话是「等它验证完毕后后 再发」，调度却在验证还没完成时就把收尾指令直接转发给了任务会话。优化调度会话系统提示词，让模型精确识别用户意图，正确处理带时间/条件前置的用户指令：带「等 X 完成 / 验证通过 / 任务结束后，再做 Y」前置条件时不得立即把 Y 发给任务会话，只记录待发指令；当任务会话报告 X 达成（或失败、停止）后再决定发送 Y 或询问用户，写清判断依据和避免漏发的方式；只改提示词，不顺带重构其他条款，不改代码逻辑。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-03

- (探索发现) 调度系统提示词源码位于 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`，由 `src/sa-dispatch/index.ts` 通过 `systemPrompt.section` 注册。
- (探索发现) 导致「立即转发」的现状根因在 `## Add messages to a task` 第 58-60 行：提示词仅把消息二分为「给任务会话的指令（A request to do, change, add, or answer something is）」与「给调度会话的备注（such as "that task waits for a value, leave it alone"）」，并硬性要求「For an instruction, append it with task_update, then deliver it with session_send to the task's session id」。因此像「等它验证完毕后再发收尾五步」这类包含后续动作的消息会被归为 instruction 并立刻触发 `session_send`。
- (探索发现) `## Handle reports` 现有规则（第 72 行）已要求收到上报前先读 `message-task-status.json`，但未要求检查是否存在等待该事件触发的挂起指令。
- (探索发现) `tests/sa-dispatch.test.ts` 严格断言 `SA_DISPATCH_PROMPT` 的 15 个 `##` 小节标题顺序以及各小节核心既有英文句子，需保持小节顺序与既有断言兼容。
- [D-001] Q: 本次优化的用户意图识别范围应聚焦在哪一层？ -> A: 聚焦「带时间/条件前置的延迟指令」，并在 `## Add messages to a task` 明确区分立即指令、带条件前置的待发指令与给调度会话的备注，在 `## Handle reports` 与 `## Other messages from the service` 补充核对与触发规则，不顺带重构其他小节。
- [D-002] Q: 当任务会话报告前置条件 X 失败、阻塞或提前停止（而非顺利达成）时，挂起的指令 Y 应如何处理？ -> A: 不自动发送 Y；立即通知用户 X 的实际结果并说明挂起的 Y 尚未发送，请用户决定是否仍要发送或取消。
- [D-003] Q: 挂起的条件指令 Y 应如何记录与防漏发？ -> A: 使用 `task_update(add_message)` 持久化记录前置条件 X 与待发指令 Y（标明 pending until X），在每次处理上报或失败通知读取 `message-task-status.json` 时核对未发出的待办条件指令；发出后记录已发送状态以防重复发送，用户取消或修改时同样记录。
- [D-004] Q: 测试、文档与变更记录的同步范围？ -> A: 不改任何运行期代码逻辑，按仓库宪章与 082/089 先例同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md`，并运行 `pnpm build` 与 `pnpm format && pnpm check`。
- [D-005] Q: 追加需求「禁止向任务会话注入 429/限流失败、用户中断/停止、调度侧等待等调度侧事实，并规范恢复/继续任务的写法」如何落地？ -> A: 并入本次 `fix/094-dispatch-user-intent` 与 PR #80，同步强化 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 禁入清单与正反例、在 `## Other messages from the service` 的 `task_session_failure` 补齐重试正文边界，同时保留全部既有测试断言并新增覆盖断言与文档说明。

## Review Record

- 2026-12-03 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户意图识别与延迟触发依赖调度会话模型遵守提示词，插件不做运行期自然语言解析或拦截 | Reason: 用户回复「自行推进」，授权按全部推荐决策 D-001 ~ D-004 落地并跳过人工审查直接完成计划、任务拆分、实现与验证

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 带时间/条件前置的用户指令不提前转发 (Priority: P1)

用户给正在运行中的任务发送了一条带前置条件的指令，例如「等它验证完毕后再把收尾五步发给它」。调度会话准确识别出这是“带前置条件的待发指令”，只把前置条件和待发指令记录到任务台账，通过 `lark_notify` 回复用户已记下并等待条件满足，绝不在当前轮次调用 `session_send` 提前把后续指令发给任务会话。

**Why this priority**: 直接解决用户反馈的核心缺陷，防止调度会话破坏任务执行顺序或过早触发收尾、合并、推送等不可逆操作。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 中新增/改写的意图识别与条件前置指令规则，以及 `tests/sa-dispatch.test.ts` 的对应断言，确认带前置条件的指令被明确排除在“立即转发”之外。

**Acceptance Scenarios**:

1. **Given** 任务会话正在修复缺陷并做开发验证，**When** 用户发消息说「等它验证完毕后再发收尾五步」，**Then** 提示词要求调度会话识别出时间/条件前置意图，不得调用 `session_send`，只记录条件与待发指令并回复用户。
2. **Given** 用户在同一条消息中同时给出立即要做的事和带前置条件的事，**When** 调度会话处理该消息，**Then** 提示词要求只发送立即部分，将延迟部分记为 pending 等待条件达成。
3. **Given** 用户发了一条不含前置条件的普通指令或问题回答，**When** 调度会话处理该消息，**Then** 提示词仍要求按既有规则追加后立即用 `session_send` 投递。

---

### User Story 2 - 前置条件达成、失败或停止时准确触发且不漏发 (Priority: P1)

当任务会话通过上报（`task_session_message`）或失败通知（`task_session_failure`）回报进展时，调度会话先核对 `message-task-status.json` 中该任务的 `messages` 记录：若报告明确表明前置条件 X 已达成，调度会话通过 `session_send` 发送待发指令 Y、用 `task_update add_message` 记录 Y 已发送，并通过 `lark_notify` 告知用户；若仅是中间进度，继续保持 pending；若 X 失败、受阻、需要用户确认或任务会话提前停止，不自动发送 Y，通知用户结果并说明 Y 尚未发送，请用户决定是否继续发送或取消。

**Why this priority**: 保证跨轮对话或上下文压缩后不会遗忘待发指令，也不会在条件失败时误发收尾操作，形成完整的持久化闭环。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 在 `## Add messages to a task`、`## Handle reports` 与 `## Other messages from the service` 中的持久化记录、触发判断依据与核对步骤，验证闭环完整且有单元测试断言覆盖。

**Acceptance Scenarios**:

1. **Given** 任务记录中存在等待「验证完毕」的挂起指令 Y，**When** 任务会话发来上报表明验证已通过并完成，**Then** 提示词要求调度会话在核对任务记录后将 Y 通过 `session_send` 发给任务会话、记录 Y 已发送并通知用户。
2. **Given** 任务记录中存在等待「验证通过」的挂起指令 Y，**When** 任务会话发来上报表明验证失败、需要用户决策或收到 `task_session_failure`，**Then** 提示词要求调度会话不自动发送 Y，通知用户结果并说明 Y 未发，请用户决定发送或取消。
3. **Given** 调度会话经历多次交互或上下文压缩，**When** 任务会话发来新的上报，**Then** 提示词要求调度会话在读取 `message-task-status.json` 时核对挂起的条件指令，避免漏发或重复发送。

---

### User Story 3 - 测试与文档同步覆盖新规则 (Priority: P2)

维护者运行测试或查阅工作机制与已知风险文档时，能够看到与 `SA_DISPATCH_PROMPT` 一致的延迟/条件指令规则及测试保障。

**Why this priority**: 遵守项目宪章对测试同步与文档归属的要求，防止后续改动无意删改提示词规则。

**Independent Test**: 运行 `pnpm format && pnpm check` 验证 `tests/sa-dispatch.test.ts` 与打包产物均通过校验，相关文档准确反映新规则。

**Acceptance Scenarios**:

1. **Given** `src/sa-dispatch/prompt.ts` 更新了条件前置指令规则，**When** 运行 `pnpm test:code`，**Then** `tests/sa-dispatch.test.ts` 新增的断言全部通过，既有 15 个小节标题顺序与所有旧断言保持通过。
2. **Given** 规则落地完成，**When** 查阅 `docs/how-it-works.md` 与 `docs/known-risks.md`，**Then** 文档对延迟/条件指令的行为与提示词边界风险的说明与源码一致。

---

### Edge Cases

- 用户在同一条消息中同时给出“现在立刻做 A”和“等 A 完成后再做 B”：只立即发送 A，将 B 记录为 pending，等待 A 完成报告后再发。
- 用户随后追加消息取消或修改尚未触发的待发指令 Y：调度会话用 `task_update add_message` 记录更新，不再发送旧的 Y。
- 任务会话发来中间进度上报（尚未达成前置条件 X）：保持 Y 挂起，不提前发送。
- 任务会话上报内容模糊、无法确定前置条件 X 是否达成：保持 Y 挂起，请任务会话澄清或向用户确认，不草率触发 Y。
- 前置条件已触发并发送 Y 后，后续再次收到任务会话的新上报：已记录 Y 发送状态，不重复发送 Y。
- 用户自己在任务会话 GUI 直接触发了后续操作（产生 `<task_log_entry>`）：保持原有日志规则，不因日志本身转发内容。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节 MUST 要求调度会话在转发消息前准确识别用户意图，区分「立即发给任务会话的指令」「带时间/条件前置的延迟指令」与「仅给调度会话的备注」。
- **FR-002**: `SA_DISPATCH_PROMPT` MUST 明确规定：当用户指令带有「等 X 完成 / 验证通过 / 任务结束后，再做 Y」等时间或条件前置时，调度会话不得立即调用 `session_send` 发送 Y，只应通过 `task_update add_message` 记录前置条件 X 与待发指令 Y（标明 pending until X），并通过 `lark_notify` 回复用户已记录、待 X 满足后再发；同一条消息兼具立即部分和延迟部分时分别处理；用户取消或修改待发指令时记录更新。
- **FR-003**: `SA_DISPATCH_PROMPT` 的 `## Handle reports` 小节 MUST 写明触发判断依据与防漏发核对：每次读取 `message-task-status.json` 时检查任务的 `messages` 是否有未发送的 pending 条件指令；仅在任务会话报告明确确认前置条件 X 达成时发送 Y、用 `task_update add_message` 记下已发送并通知用户；中间进度保持等待；报告显示 X 失败、受阻、需用户确认或未达成即停止时不发送 Y，通知用户结果并说明 Y 未发、询问是否发送或取消；报告不清时保持等待并请澄清或询问用户。
- **FR-004**: `SA_DISPATCH_PROMPT` 的 `## Other messages from the service` 小节 MUST 在 `task_session_failure` 条目中补充检查 `message-task-status.json` 中待发条件指令的要求：轮次失败时不发送 pending 指令，告知用户尚未发送并询问是否发送或取消。
- **FR-005**: 修改 MUST 严格限定在 `src/sa-dispatch/prompt.ts` 中与用户意图识别、带条件前置指令记录/触发直接相关的三处段落，保持 15 个 `##` 小节标题顺序、英文祈使句风格与不相关条款原样不变，不修改任何运行期代码逻辑。
- **FR-006**: `tests/sa-dispatch.test.ts` MUST 同步新增断言覆盖新规则并保留全部既有断言；`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` MUST 同步更新。
- **FR-007**: `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 与 `## Other messages from the service` MUST 明确列出调度侧事实禁入清单（失败原因与限流/429/超时/服务拦截、模型与路由切换、用户停止或 GUI 中断如 `user_stop`/`task_log_entry`、调度侧等待/暂存、会话归档/恢复/接管/置顶状态、工作区/工作目录、会话 id），并规定恢复、重试或继续任务时只发送任务下一步内容，禁止附带「你刚才 429」「用户停下了 xxx」等前情，同时剥离用户消息中只面向调度的运维/中断背景。

### Key Entities

- **调度提示词 (`SA_DISPATCH_PROMPT`)**: 定义在 `src/sa-dispatch/prompt.ts` 中，指导 `SA-调度会话` 识别用户意图、转发消息与处理任务上报的系统提示词常量。
- **带前置条件的待发指令 (Deferred Instruction)**: 用户发给调度会话、包含时间或条件前置的后续指令，以 `task_update add_message` 持久化记录前置条件 X、待发正文 Y 及 pending / 已发送 / 已更新状态。
- **任务记录 (`message-task-status.json`)**: 由 `task_update` 维护的任务台账，在跨轮和压缩后作为核对挂起条件指令的唯一持久化来源。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `src/sa-dispatch/prompt.ts` 完整覆盖意图区分、禁止提前发送带条件前置的 Y、基于任务会话报告判断 X 达成/中间进度/失败停止/含糊的规则，以及依托 `message-task-status.json` 核对防漏发/防重发的闭环。
- **SC-002**: `src/sa-dispatch/prompt.ts` 的 15 个小节标题顺序与无关条款保持不变，无任何运行期逻辑代码改动。
- **SC-003**: `tests/sa-dispatch.test.ts` 全部通过并覆盖新增提示词规则；`pnpm build`、`pnpm format && pnpm check` 与 `pnpm test:dist` 零错误通过。

## Assumptions

- 本次变更为纯系统提示词、单元测试与文档同步，不新增工具、不修改 `message-task-status.json` schema、不添加运行期拦截代码。
- 提示词使用英文编写，与 `SA_DISPATCH_PROMPT` 现有全文语言风格保持一致。
- 规则遵守依赖调度会话模型按提示词执行，插件不做运行期自然语言意图解析。

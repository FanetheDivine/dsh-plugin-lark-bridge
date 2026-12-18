# Feature Specification: 移除 send_report 工具注入并更新提问拦截指引

**Feature Branch**: `feat/105-remove-send-report-tool`

**Created**: 2026-12-19

**Status**: Approved

**Change Category**: 插件变更

**Input**: User description: "不再注入send_report工具。遇到askuserquestion明确告知 “当前turn你输出的最后一段文本将被反馈给用户，提供充足的背景和详细的问题，然后结束turn”"

## Open Decisions

无。全部实质性未决项已在澄清阶段确认。

## Clarifications

### Session 2026-12-19

- [D-001] Q: 被管理会话在同一轮调用过 `ask_user_question` 后结束轮次时，自动上报的 `kind` 应如何标记，以及调度会话如何据此更新任务状态？ -> A: 取消 `kind` 分类区分，所有自动上报统一算作 `progress`；调度会话根据报告正文自行判断任务应更新为 `in_progress` 还是 `waiting_user`。
- [D-002] Q: 前端用于展示 `send_report` 成功结果的上报卡片（`ReportCard`、节点注册与相关文案）应如何处理？ -> A: 彻底删除前端上报卡片、节点定义、样式与相关文案键，历史会话中的旧 `send_report` 记录退回宿主默认工具行显示。
- [D-003] Q: 拦截 `ask_user_question` 时返回给模型的指令采用英文还是中文？ -> A: 使用英文表达全部要点，延续仓库既有提示词语言惯例。

## Review Record

- 2026-12-19 | Decision: Approved | Scope: current full document | Open items: none | Risks: 问题送达依赖模型遵循英文指引输出最后一段文本并结束轮次；waiting_user 状态由调度会话阅读正文判断

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 会话工具表不再包含 `send_report` (Priority: P1)

任何会话在运行过程中都不再看到 `send_report` 工具。任务会话正常输出回复正文即可；轮次正常结束且没有运行中子代理时，插件把本轮最后一段文本统一作为 `progress` 上报给调度会话。

**Why this priority**: 去掉 `send_report` 注入是本次需求的核心目标，消除模型被冗余工具干扰或误调的问题。

**Independent Test**: 启动普通会话、被管理任务会话与调度会话，检查各会话可见工具集合均不含 `send_report`；被管理会话正常结束一轮后，调度会话收到该轮最后一段文本的自动上报。

**Acceptance Scenarios**:

1. **Given** 插件已加载且调度功能启用，**When** 普通会话、被管理任务会话或调度会话发起模型请求，**Then** 请求的工具列表中不包含 `send_report`。
2. **Given** 一个被管理任务会话正常结束一轮且无运行中子代理，**When** 助手输出了非空回复文本，**Then** 插件将该轮最后一段助手文本统一作为 `progress` 存档并投递给调度会话。
3. **Given** 调度会话收到内容不清晰的任务报告需要重发，**When** 调度会话向任务会话发送重发请求，**Then** 提示词引导调度会话要求任务会话直接回复当前状态与待确认点，不提及 `send_report`。

---

### User Story 2 - 被管理会话提问收到直接输出并结束轮次的英文指引 (Priority: P1)

被管理任务会话调用 `ask_user_question` 时，插件拦截调用并直接返回英文指引：未收到用户回答，不要再次调用 `ask_user_question`；当前 turn 输出的最后一段文本将被反馈给用户，要求模型提供充足的背景和详细的问题，然后结束当前 turn。模型输出完整问题并结束本轮后，插件通过轮次自动上报把该段文本送达调度会话与用户。

**Why this priority**: 去掉 `send_report` 后，被管理会话必须通过本轮最终输出文本向用户提问；指引不明确会导致模型继续尝试工具调用或遗漏关键背景。

**Independent Test**: 在被管理会话中调用 `ask_user_question`，断言工具未进入宿主等待面板，直接成功返回英文新指引，包含「最后一段文本将反馈给用户」「提供充足背景与详细问题」「结束当前 turn」要点且不含 `send_report`；随后模型输出正文并结束本轮，验证调度会话收到该文本。

**Acceptance Scenarios**:

1. **Given** 会话已被调度会话管理，**When** 模型调用 `ask_user_question`，**Then** 提问不进入宿主等待状态，工具直接成功返回英文新指引，明确告知当前轮次输出的最后一段文本将被反馈给用户、需提供充足背景与详细问题、随后结束当前轮次，且不提及 `send_report`。
2. **Given** 会话在未被管理时已处于 `ask_user_question` 等待状态，**When** 该会话被接管或插件启动扫描取消该等待，**Then** 等待被终止并给出不含 `send_report` 的英文取消说明，下一次模型请求前补充同一套英文新指引。
3. **Given** 未被管理的普通会话或调度会话，**When** 调用 `ask_user_question`，**Then** 保持宿主原有提问行为。

---

### User Story 3 - 调度会话口径与前端展示彻底清理 `send_report` (Priority: P2)

调度会话的工具描述、系统提示词、前端界面与文档统一围绕「轮次结束自动上报」描述任务会话的回报机制，不再残留 `send_report` 工具引导，也不再注册 `send_report` 专用上报卡片。调度会话阅读上报正文自行判断任务状态应置为 `in_progress` 还是 `waiting_user`。

**Why this priority**: 保持调度会话提示词、前端与文档一致，彻底清除废弃概念和死代码。

**Independent Test**: 检查调度会话提示词与工具描述，确认不再要求调用 `send_report` 且按报告正文判断 `in_progress` / `waiting_user`；检查前端注册表与样式/文案，确认不再注册 `lark-report-result` 或 `ReportCard`，通知卡片（`lark_notify`）与配置页正常工作。

**Acceptance Scenarios**:

1. **Given** 调度会话加载系统提示词与调度工具集，**When** 调度会话阅读 `session_manage` 描述与报告处理规则，**Then** 全部引导指向任务会话直接输出并经轮次自动上报送达，且状态更新规则要求根据报告正文判断是否需要等待用户（`waiting_user`）或继续进行（`in_progress`）。
2. **Given** 会话被 `session_manage` 接管，**When** 最后一轮已正常结束且有非空文本、无运行中子代理，**Then** 接管补发照常把该轮最后一段文本作为 `progress` 投递给调度会话。
3. **Given** 用户在浏览器打开历史包含 `send_report` 工具调用的会话或普通会话，**When** 界面渲染对话流，**Then** 插件不再注册 `send_report` 上报卡片节点与组件，历史记录沿用宿主默认工具行显示，`lark_notify` 通知卡片不受影响。

### Edge Cases

- 被管理会话在同一轮多次或并发调用 `ask_user_question` 时，每次调用都返回同一套英文新指引，不进入等待面板，也不立即中断轮次。
- 被管理会话调用 `ask_user_question` 后，如果用户主动停止该轮、该轮异常结束、无非空文本或仍有运行中子代理，轮次结束自动上报保持既有约束，不补发报告。
- 被管理会话调用 `ask_user_question` 后输出了多段助手文本，自动上报仍取该轮最后一段文本。
- 其他执行前钩子拒绝或取消 `ask_user_question` 时，保持该拒绝或取消决定。
- 历史任务存档目录中已存在的 `origin="send_report"` 或 `kind="question"` 报告文件仍可被调度会话按既有路径正常读取，无需迁移历史文件。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 插件 MUST NOT 向任何会话（普通会话、被管理任务会话、调度会话）注册或注入 `send_report` 工具。
- **FR-002**: 被管理会话调用 `ask_user_question` 时，插件 MUST 拦截执行体并直接成功返回固定指引文本，避免进入宿主等待面板，同时保持当前轮次继续。
- **FR-003**: 拦截 `ask_user_question` 返回的指引文本 MUST 使用英文，且 MUST 明确传达以下全部要点，同时 MUST NOT 提及 `send_report`：
  - 当前会话由调度会话管理，未收到用户回答，不要再次调用 `ask_user_question`；
  - 当前 turn 输出的最后一段文本将被反馈给用户；
  - 需提供充足的背景（任务目标、当前进展、已完成内容与阻塞点）和详细的问题（各问题、选项、影响及适当建议），确保用户脱离当前会话也能独立看懂并回答；
  - 输出完成后结束当前 turn。
- **FR-004**: 被管理会话已有等待中的 `ask_user_question` 被取消时，英文取消错误文本与下一次模型请求前补充的一次性提醒 MUST 使用与 FR-003 一致的口径，且 MUST NOT 提及 `send_report`。
- **FR-005**: 未被管理会话与调度会话调用 `ask_user_question` 时，插件 MUST 保持宿主原有行为。
- **FR-006**: 被管理会话正常结束一轮、有非空助手文本且无运行中子代理时，插件 MUST 将该轮最后一段助手文本统一作为 `progress` 存档并投递给调度会话；`session_manage` 接管会话时的补发 MUST 沿用同一判定。
- **FR-007**: 上报不再区分 `kind` 分类，自动上报统一按 `progress` 处理；`SA-调度会话` 的提示词与 `task_update` 说明 MUST 改为要求调度会话阅读报告正文，自行判断任务是保持 `in_progress` 还是置为 `waiting_user`（当报告提出需要用户决定或确认的问题时）。
- **FR-008**: `SA-调度会话` 的系统提示词与 `session_manage` 工具描述 MUST 移除要求任务会话调用 `send_report` 的说明，重发请求改为要求任务会话直接回复当前状态与待确认点。
- **FR-009**: 浏览器前端 MUST 彻底删除 `send_report` 上报卡片（组件、节点定义、样式表及 `report.*` 国际化字典键）及其槽位/事件定义注册，同时保持 `lark_notify` 通知卡片与配置页行为不变。
- **FR-010**: 仓库技术文档与自动化测试 MUST 同步更新以反映移除 `send_report` 工具注入、统一 `progress` 上报、删除前端上报卡片及新的英文提问拦截指引。

### Key Entities

- **提问拦截指引（S）**: 被管理会话调用 `ask_user_question` 时作为工具结果返回的英文固定指令，也用于取消既有等待提问后的一次性提醒；引导模型在当前 turn 最后一段文本中提供充足背景与详细问题后结束本轮。
- **轮次自动上报**: 被管理会话一轮正常结束且无运行中子代理时，插件提取该轮最后一段助手文本、统一作为 `progress` 存档并投递给调度会话的报告记录。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 任意会话（普通、被管理、调度）的模型请求工具表中 `send_report` 出现次数为 0。
- **SC-002**: 被管理会话调用 `ask_user_question` 100% 在工具体执行前被接管，返回英文指引完整包含「当前 turn 最后一段文本将反馈给用户」「提供充足背景与详细问题」「结束当前 turn」要点且 0 处提及 `send_report`。
- **SC-003**: 被管理会话在提问被拦截后输出正文并正常结束本轮，调度会话 100% 收到包含该最后一段文本的 `progress` 自动上报，且存档与投递链路无报错。
- **SC-004**: 调度会话提示词、调度工具描述与活跃源码中不存在引导模型调用 `send_report` 的文本；浏览器前端不再注册 `lark-report-result` 与 `lark-report` 卡片。
- **SC-005**: 全量格式化、静态检查、构建与测试（`pnpm format && pnpm check` 及 `pnpm build`）100% 通过。

## Assumptions

- 历史归档目录中已写入磁盘的报告文件（可能含 `origin: "send_report"`、`kind: "question"` 或 `desc` front matter）仍可按原路径由调度会话正常读取，无需迁移历史文件。
- 轮次自动上报的存档格式、git 提交、投递队列与失败通知机制维持现状。
- 提问拦截后问题能否送达依赖模型按英文指引输出最后一段正文并正常结束轮次，与此前依赖模型遵守指令的边界一致。

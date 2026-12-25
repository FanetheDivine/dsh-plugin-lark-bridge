# Feature Specification: 调度会话 Fork 会话工具

**Feature Branch**: `feat/114-dispatch-session-ask`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "需求改为 Fork 会话的工具：从最后一个可分叉点进行 Fork；提供一个 Session ID 进行 Fork；如果被 Fork 的会话分叉点不是最后（比如它失败了或者运行中），在结果中进行提醒；被 fork 的会话不自动加入任务；直接从最末端 Fork，不需要额外提醒；参数只要 Session ID（不要 title）。"

## Clarifications

### Session 2026-12-25

- Q: 最后一个轮次失败或被中止时，「最后一个可分叉点」的界定？ → A: 直接从源会话最末端 Fork（使用宿主 `latest-started` 切点在最后一条已存储事件分叉并自动闭合未结束轮次），不在结果中附带额外提醒。
- Q: Fork 工具名称与可选标题参数？ → A: 工具名为 `session_fork`，参数仅接收必填 `session_id`，不设 `title` 参数。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 从指定会话最末端 Fork 新会话 (Priority: P1)

用户希望基于某个已有会话开启一条独立的分支对话继续探索或处理其他事项，同时保持原会话状态不被改变，且新会话不自动纳入任务调度台账。调度会话调用 `session_fork` 并传入源会话 ID，工具从源会话最末端分叉创建新会话并返回新会话 ID，新会话保持为独立普通会话。

**Why this priority**: 这是本需求的唯一核心能力，让调度会话能够直接复用 DSH 原生会话分叉能力，同时与任务管理解耦。

**Independent Test**: 给定一个已有对话轮次的源会话，调用 `session_fork` 传入 `session_id`，工具调用宿主在源会话最末端分叉出新会话并返回新会话 ID，原会话不受影响，且任务台账中不会自动为新会话创建任务。

**Acceptance Scenarios**:

1. `[Unit: Function I/O]` **Given** 源会话已开始至少一轮对话（无论末尾已完成、失败或仍在运行），**When** 调度会话传入 `session_id` 调用 `session_fork`，**Then** 工具通过宿主 `sessionController.forkSession` 以 `latest-started` 切点从最末端分叉并返回 `{ sessionId }`，结果中不包含额外提醒字段。
2. `[Unit: Function I/O]` **Given** `session_fork` 成功创建分支会话，**When** 检查任务管理服务与注册行为，**Then** 工具不调用 `createTask` 或 `manageSession`，新会话不自动加入任务台账，原会话保持不变。

---

### User Story 2 - 参数校验、错误反馈与提示词引导 (Priority: P2)

当 `session_id` 为空、源会话不存在、源会话没有已开始的轮次或宿主分叉失败时，工具返回明确的错误；调度会话提示词说明 `session_fork` 的用途、仅传 `session_id` 的参数、从最末端分叉且不自动加入任务的行为。

**Why this priority**: 明确的参数校验、错误反馈与提示词约束能避免调度会话传入无效标识或误以为新分支已自动接入任务管理。

**Independent Test**: 传入空 `session_id`、不存在的会话 ID 或无可分叉轮次的空白会话，验证工具返回明确错误；检查调度提示词包含 `session_fork` 的行为与通知说明。

**Acceptance Scenarios**:

1. `[Unit: Function I/O]` **Given** `session_id` 缺失或为空白字符串，**When** 执行 `session_fork`，**Then** 工具在参数校验阶段抛出 `ToolArgsError` 且不调用宿主分叉接口。
2. `[Unit: Function I/O]` **Given** 源会话不存在或尚无已开始的轮次（宿主抛出 `session/not-found` 或 `session/fork-unavailable` 等错误），**When** 执行 `session_fork`，**Then** 工具向调用方返回清晰包含失败原因的错误且不残留新会话。
3. `[Unit: Function I/O]` **Given** `sa-dispatch` 加载并注册提示词，**When** 读取 `SA_DISPATCH_PROMPT`，**Then** 提示词说明使用 `session_fork` 从指定 `session_id` 最末端分叉创建新会话、新会话不自动加入任务（仅在用户需要时调用 `session_manage`）以及操作成功后通过 `lark_notify` 告知用户。
4. `[Real-Device: DSH]` **Given** 真实 DSH 宿主装载本插件并存在已完成与运行中的会话，**When** 调度会话分别对两者调用 `session_fork`，**Then** 两者均成功在源工作区生成可解析的新分支会话，运行中源会话持续正常运行且不被打断，新会话均未自动加入任务台账。

---

### Edge Cases

- `session_id` 包含首尾空白时，在校验前执行 `trim()`，纯空白字符串视为无效输入并拒绝。
- 源会话只有已开始但尚未结束的运行中轮次或末轮失败/中断时，`latest-started` 从源会话最后一条已存储事件切分，由宿主自动追加 `forked` 闭合事件，无需特殊回退或额外提醒。
- 源会话没有任何已开始轮次（空白会话）时，宿主返回 `session/fork-unavailable`，工具透传清晰错误。
- 宿主 `sessionController` 未提供或未就绪时，`sa-dispatch` 不注册需要该服务的工具，不阻塞其他调度工具加载。
- 源会话处于冷存储或已归档状态时，`forkSession` 通过只读观察读取历史并生成独立未归档分支，不唤醒或解除源会话归档。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `sa-dispatch` 子行 MUST 在宿主 `sessionController` 可用时为 `SA-调度会话` 注册 `session_fork` 工具。
- **FR-002**: `session_fork` MUST 仅接收必填字符串参数 `session_id`（不提供 `title` 参数），并对空白输入抛出参数校验错误。
- **FR-003**: `session_fork` MUST 调用宿主 `sessionController.forkSession` 并指定 `{ kind: 'latest-started' }` 切点，直接从源会话最末端创建分支会话并返回 `{ sessionId }`，结果中不包含额外提醒。
- **FR-004**: `session_fork` 创建的新会话 MUST 保持为普通未管理会话，不得自动创建任务或自动调用 `session_manage` 加入任务台账。
- **FR-005**: 当源会话不存在、没有已开始轮次、被中止或宿主分叉失败时，`session_fork` MUST 返回清晰的错误信息。
- **FR-006**: `SA-调度会话` 提示词 MUST 说明 `session_fork` 仅接受 `session_id` 从最末端创建分支会话、新会话不自动加入任务，以及执行成功后通过 `lark_notify` 回复用户。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 传入有效 `session_id` 时，`session_fork` 在单次工具调用中成功返回 `{ sessionId }`，源会话状态与任务台账条数均保持不变（0 变更）。
- **SC-002**: 针对缺失或空白 `session_id`、不存在的会话与无已开始轮次的会话，100% 返回明确校验或执行错误，不产生孤儿会话。
- **SC-003**: 真实 DSH 宿主实机测试验证 `SA-调度会话` 工具表包含 `session_fork`，对已完成会话与运行中会话执行分叉均成功且不触发任务自动创建。

## Assumptions

- 宿主 `SA-调度会话` 运行环境的 `sessionController` 实现 `forkSession(sessionId, plan)` 接口并支持 `{ kind: 'latest-started' }` 切点（已于当前宿主 `0.4.0-alpha.1` 源码核实）。
- 新分支会话归属源会话所属工作区且采用宿主默认命名与置顶状态（均由 `sessionController.forkSession` 处理），如需置顶或纳管由调度会话按需调用 `session_pin` 或 `session_manage`。

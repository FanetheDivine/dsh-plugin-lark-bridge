# Data Model: 移除 send_report 工具注入并更新提问拦截指引

## Entities & Types

### 1. 上报类型与来源（`src/lark-super-agent/api.ts`）

- **`REPORT_KINDS`**: `readonly ['progress']`（仅保留 `progress`）。
- **`ReportKind`**: `'progress'`。
- **`ReportOrigin`**: `'send_report' | 'turn_end' | 'ask_intercept'`（新上报固定产出 `'turn_end'`；保留 `'send_report'` 与 `'ask_intercept'` 以兼容历史存档类型）。
- **`SendReportInput`**:
  - `kind?: ReportKind`（缺省为 `'progress'`）
  - `text?: string`
  - `files?: string[]`
  - `desc?: string`

### 2. 轮次自动上报状态（`src/lark-super-agent/managed/turn-report.ts`）

`TurnState`（每会话单轮累计状态）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `turn` | `number` | 轮次编号 |
| `text` | `string` | 本轮最近一条非空助手文本 |
| `settled` | `boolean` | 是否已收到该轮 `turn/end` |
| `reason` | `string` | `turn/end` 的 `reason.kind` |
| `reportedTaskId` | `string \| undefined` | 该轮自动上报已投递到的任务标识（用于接管补发去重） |

状态转换：
1. `turn/start` -> 重置为新 `TurnState`。
2. `assistant/message` -> 非空文本覆盖 `text`。
3. `turn/end` -> 置 `settled = true`、`reason = reason.kind`；满足 `reason === 'completed'`、`text.trim() !== ''`、无运行中子代理且会话已被管理时，以 `{ kind: 'progress', text }`、`origin: 'turn_end'` 投递并写入 `reportedTaskId`。
4. `catchUp(sessionId, taskId)` -> 在同一会话串行队列内复核上述条件且 `reportedTaskId !== taskId` 时补发。

### 3. 提问拦截指引与取消反馈（`src/lark-super-agent/managed/task-rules.ts`、`ask-guard.ts`）

- **`TASK_RULES_SOURCE_KIND`**: `'lark-task-rules'`（保持不变）。
- **`TASK_RULES_TEXT`**: 英文固定指引正文，作为被管理会话调用 `ask_user_question` 的成功返回文本，以及既有等待被取消后的一次性 `agent/pre-step` 提醒正文。
- **`ASK_BLOCKED_ERROR`**: 英文取消错误文本，用于被接管或 `sweep` 取消已在等待的 `ask_user_question`。

### 4. 任务状态更新规则（调度会话侧）

任务台账 `TaskStatus` 维持 `'in_progress' | 'waiting_user' | 'failed'` 不变：
- 收到 `<task_session_message>` 后，调度会话阅读报告正文决定：
  - 报告包含需要用户决策或确认的问题 -> `task_update(status: 'waiting_user')`
  - 其余进展或结果 -> `task_update(status: 'in_progress')`
- 收到 `<task_session_failure>` -> `task_update(status: 'failed')`
- 收到 `<task_log_entry type="user_message">` 且任务为 `waiting_user` -> `task_update(status: 'in_progress')`

### 5. 前端槽位与国际化字典（`src/client/`）

- `conversation.chat.node` 槽位仅注册 `lark-notify`（`NotifyCard`），移除 `lark-report`（`ReportCard`）。
- `uiConversation.events` 仅注册 `lark-notify-result`，移除 `lark-report-result`。
- `src/client/locales.ts` 移除全部 12 个 `report.*` 键，保留 `auth.*`、`config.*`、`taskConfig.*`、`notify.*`。

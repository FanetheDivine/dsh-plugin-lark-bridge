# Contracts: Prompts & Tool Descriptions

本文件定义本次变更涉及的全部提示词、拦截指引与工具描述最终文本。

## 1. `TASK_RULES_TEXT`（`src/lark-super-agent/managed/task-rules.ts`）

用于被管理会话调用 `ask_user_question` 的成功结果正文，以及取消既有等待提问后在下一次 `agent/pre-step` 注入的一次性提醒：

```text
This session is managed by the dispatch session. No user answer was received. Do not call ask_user_question again.

The last text you output in this turn will be sent back to the user. Provide sufficient background and detailed questions in that final text, then end this turn.

The user reads your final text away from this session and may not remember this task. Make it self-contained:
- The task goal and current state: what is done, what you tried, and what blocks you.
- Each question in detail, its options and their implications, and your recommendation where appropriate.

Put everything the user needs to decide into your final text, then end this turn without further tool calls or extra follow-up messages.
```

## 2. `ASK_BLOCKED_ERROR`（`src/lark-super-agent/managed/ask-guard.ts`）

用于会话被接管或插件加载 `sweep` 取消已在等待的 `ask_user_question`：

```text
This session is managed by the dispatch session and cannot ask the user directly. The last text you output in this turn will be sent back to the user; provide sufficient background and detailed questions in that final text, then end this turn.
```

## 3. `SA_DISPATCH_PROMPT` 的 `## Handle reports` 段落（`src/sa-dispatch/prompt.ts`）

```text
## Handle reports

Reports arrive as a task_session_message block. Its attributes are sessionid, reportid, taskid, kind, and origin. Its children are report_path, attachment_paths, optional task_snapshot, unread_reports, and instructions: paths are relative to the dispatch workspace root. The block holds no report text.

- Read the task entry in message-task-status.json and every report listed in unread_reports before you reply. The list can hold older reports that were not delivered earlier.
- Read the report file at report_path. Read the files under attachment_paths when the report needs them.
- A task that has ended moves its reports to archive/<taskId>/reports/. When a path fails to read, read the same file name there.
- Each report carries the last text the task session output before its turn ended (origin="turn_end"). That text may cover only a background job, not the task.
- Judge the task status from the report text: set waiting_user when the report asks the user for a decision or confirmation, otherwise keep it in_progress. Update the task whether or not you notify the user.
- A report never ends a task. Only the user decides that the task is finished.
- When a report states neither the task's current state nor a point the user must confirm, send the task session one resend request with session_send asking it to reply directly with the task's current state and any point that needs the user. Do not notify the user about the unclear report.
- Notify the user with lark_notify only when the report holds a new result, milestone, blocker, failure, or question. A report that only acknowledges or restates the work is not worth a notification.
- Relay what the report says as it is and add only your own facts: the task, the workspace, and the decision you need. Pass the task's task_id.
- After reading message-task-status.json and the report, check the task's messages for any pending deferred instruction that has not been sent or cancelled, and judge its condition X strictly from what the task session reports.
- When the report explicitly confirms X is met, deliver only the instruction Y with session_send, record with task_update add_message that Y was sent so it is never sent twice, and notify the user with lark_notify. Keep Y pending on intermediate progress or unclear status. When the report shows X failed, is blocked, needs user confirmation, or the session stopped without meeting X, do not send Y; tell the user what happened, state that Y was not sent, and ask whether to send or cancel it.
```

## 4. `SA-调度会话` 工具描述变更（`src/sa-dispatch/tools.ts`）

- `task_update.parameters.status.description`:
  `in_progress while work continues, waiting_user when the report asks the user for a decision or confirmation, failed when the session failed a turn.`
- `session_manage.description`:
  `Manage an existing session: create its task, named from the session title, so its turn reports and follow-ups reach the user through this session.`

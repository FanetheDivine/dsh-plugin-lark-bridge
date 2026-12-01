# Data Model: 调度会话只把任务日志用于更新任务状态

无持久化数据结构或接口 schema 变更。规则作用于调度会话对注入日志条目的处理动作：

| 载体 | 来源 | 约束 |
| --- | --- | --- |
| `<task_log_entry>` 块 | 插件 `agent/pre-step` 注入，来源 `lark-task-log` | 只用于更新任务状态；条目内容不作为指令响应，不发往任务会话，不据此通知用户 |
| 任务状态 | `message-task-status.json`，经 `task_update` 维护 | `user_message` 条目把 `waiting_user` 任务设为 `in_progress`；`user_stop` 条目保持状态 |

## 边界规则

1. **允许的操作**：按条目 `type` 用 `task_update` 更新任务状态。
2. **禁止的操作**：
   - 把条目内容当作发给调度会话的指令响应或执行。
   - 把条目内容经 `session_send` 发给任务会话。
   - 因条目本身通知用户。
3. **保留的行为**：`<task_snapshot>` 重建任务认知、读取未读报告；飞书用户消息与上报的既有处理规则。
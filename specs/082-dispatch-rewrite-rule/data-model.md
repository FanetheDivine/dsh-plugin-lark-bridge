# Data Model: 调度会话转发用户消息的重写边界

无持久化数据结构或接口 schema 变更。规则作用于调度会话向任务会话写入或记录的用户消息文本载体：

| 载体 | 工具与字段 | 约束 |
| --- | --- | --- |
| 新建任务首条提示 | `session_create` 的 `prompt` | 允许为表达清晰而适当重写；不得添加用户未描述的内容；不得扩充用户提问或请求的范围；不含会话元信息 |
| 已有任务追加投递 | `session_send` 的 `text` | 同上 |
| 任务台账消息记录 | `task_update` 的 `add_message.text` | 同上 |

## 边界规则

1. **允许的操作**：为语句清晰做适当重写（`rewrite a user message for clarity`）。
2. **禁止的操作**：
   - 添加用户未描述的内容（`never add anything the user did not describe`）。
   - 扩充用户提问或请求的范围（`never widen the scope of the user's question or request`）。
3. **保留的内容**：用户原话中明确提及的事实与任务所需的具体文件路径。

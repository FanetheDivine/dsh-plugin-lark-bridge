# Data Model: 调度会话识别用户意图与带前置条件的延迟指令

**Feature**: `094-dispatch-user-intent` | **Date**: 2026-12-03

本次变更不修改代码与持久化 JSON schema，仅定义提示词层面的消息分类与待发指令状态流转。

## 实体与分类

### 1. 归属未结束任务的用户消息分类（意图维度）

| 分类 | 判定依据 | 调度动作 |
| --- | --- | --- |
| 立即指令（Immediate instruction） | 要求任务会话现在执行、修改、补充或回答问题 | `task_update(add_message)` → `session_send` → `lark_notify` |
| 延迟条件指令（Deferred instruction） | 带时间/条件前置（如「等 X 完成 / 验证通过 / 结束后，再发 Y」） | 禁止 `session_send`；`task_update(add_message)` 记录前置条件 X 与待发正文 Y（标明 `pending until X`）→ `lark_notify` 告知已记录并等待 X |
| 给调度会话的备注（Note meant for you） | 仅告知调度会话背景或策略，不是要任务会话执行的内容 | 不调用 `session_send`；`task_update(add_message)` → `lark_notify` |
| 混合消息 | 同一条消息兼具立即部分 A 与条件部分 B | A 按立即指令投递，B 按延迟条件指令记录 |

### 2. 延迟条件指令状态流转（依托 `message-task-status.json` 的 `messages`）

```text
pending until X
  ├─ 报告明确确认 X 达成 ──► session_send(仅 Y) ──► task_update(add_message: Y sent) ──► lark_notify
  ├─ 报告为中间进度或未说明 X ──► 保持 pending（不发送 Y）
  ├─ 报告显示 X 失败/阻塞/需确认/未达成即停止，或 task_session_failure ──► 不发送 Y ──► lark_notify 告知结果与 Y 未发，请用户决定发送或取消
  └─ 用户后续消息取消或修改 Y ──► task_update(add_message: 记录变更)
```

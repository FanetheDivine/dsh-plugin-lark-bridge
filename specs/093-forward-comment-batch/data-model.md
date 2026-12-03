# Data Model: 转发消息与评论同批注入

## 队列条目 `QueuedMessage`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 飞书 `message_id` |
| `createdAt` | number | `create_time` 毫秒时间戳，批次排序键 |
| `receivedAt` | number | 事件到达插件的时间，日志用 |
| `event` | FeishuEvent | 原始事件，渲染块时使用 |
| `quote` | QuotedMessage \| undefined | 被引消息；无引用时为 undefined |

## 批次 `Batch`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `entries` | QueuedMessage[] | 窗口结束时队列的全部条目，按 `createdAt` 升序 |
| `ids` | Set<string> | 本条批次的消息标识集合，用于引用省略 |
| `text` | string | 每条一个 `<lark-message>` 块，块之间一个换行 |

## 窗口状态

| 状态 | 触发 | 结果 |
| --- | --- | --- |
| 空闲 | 队列为空且无常驻计时 | 等待入队 |
| 计时中 | 入队 | 重建 1 秒计时；同窗口的等待者共用 promise |
| 到点 | 计时器回调 | 清句柄、resolve promise、由投递链取走队列 |
| 注入中 | 批次已取走 | 新消息重新开启窗口，前一批结束后注入 |
| 停止 | `stop()` | 清计时、resolve promise、清空队列并记录条数 |

## 渲染规则

| 条件 | 块内容 |
| --- | --- |
| 无引用 | 属性加正文或类型占位 |
| 有引用，被引消息不在本批 | `<quote>` 块加正文 |
| 有引用，被引消息在本批 | 省略 `<quote>` 块，保留 `reply_to` 属性与正文 |
| `merge_forward` | 正文为 `<forwarded_messages message_id="…"/>` |

## 不改动的状态

`state.json` 的 `sessionId`、`workspaceRoot`、`title`、`seen`、`updatedAt` 与去重窗口语义不变。
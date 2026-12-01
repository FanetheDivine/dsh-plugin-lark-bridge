# Data Model: 通知正文渲染 Markdown

## 通知调用参数（`lark_notify`）

| 字段 | 类型 | 规则 |
| --- | --- | --- |
| `text` | string | 必填、非空；文本模式与卡片模式共用，按 Markdown 解释 |
| `mode` | `'text' \| 'card'` | 缺省 `text` |
| `summary` | string | 卡片模式必填；文本模式忽略 |
| `reply_to` | string | 可选；首条消息作为对该消息的回复 |
| `task_id` | string | 可选；解析台账后在正文前补写「<title> (<task id>)」 |

## GUI 卡片数据（`NotifyCardData`）

| 字段 | 来源 | 展示 |
| --- | --- | --- |
| `text` | `tool/call` 参数的 `text` | 展开态 Markdown 正文 |
| `summary` | `mode === 'card'` 时的 `summary` | 头部单行纯文本 |
| `taskId` | `task_id` | 底部任务行 |
| `sessionId` | `tool/result.meta` | 底部会话行 |

字段与来源不变；变化只在正文区由纯文本改为 Markdown 渲染。

## 出站消息（`Outgoing`）

| 字段 | 说明 |
| --- | --- |
| `type` | `'post'`（文本模式）或 `'interactive'`（卡片） |
| `body` | 文本模式为 Markdown 原文；卡片模式为卡片 JSON 字符串 |

文本模式此前发送 `'text'`，现改为 `'post'`；卡片模式不变。

## 出站选择规则

| 条件 | 结果 |
| --- | --- |
| `mode === 'card'` | 折叠面板卡片，默认收起 |
| `mode === 'text'` 且正文（含首行任务名）字符数 ≤ 15 000 | 一条 post 富文本消息 |
| `mode === 'text'` 且字符数 > 15 000 | 无折叠面板的正文卡片，标题取正文首行截断 |

## 正文卡片（无折叠面板）

```json
{
  "schema": "2.0",
  "config": { "update_multi": true, "width_mode": "default" },
  "header": { "title": { "tag": "plain_text", "content": "<首行截断>" } },
  "body": { "elements": [{ "tag": "markdown", "content": "<完整 Markdown>" }] }
}
```

- 标题取自正文第一个非空行，压成单行，超过 200 字符截到 199 字符并加省略号。
- `taskLabel` 存在时写入 `header.subtitle`。
- 体积超过 28 000 字节时在段落边界拆成多张，标题带「（i/n）」。

## 状态与副作用

| 项目 | 变化 |
| --- | --- |
| 已发送消息 | 不撤回；失败按现有错误码返回已发送条数 |
| `idempotency-key` | 沿用 `lark-notify-<uuid>-<index>` |
| 本地配置 | 不新增字段 |

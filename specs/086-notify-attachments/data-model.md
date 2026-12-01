# Data Model: 通知发送附件

## 附件（Attachment）

一次通知要发出的一个本地文件。由 `lark_notify` 的 `attachments` 数组逐项解析得到。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `path` | string | 解析后的绝对路径（Host 原生形式） |
| `name` | string | 文件名，来自 `basename(path)`；作为 CLI 参数与飞书侧显示名 |
| `dir` | string | 文件所在目录，作为 lark-cli 的工作目录 |
| `kind` | `'image'` \| `'file'` | 由扩展名决定 |

### 解析顺序

输入 `raw`（非空字符串）依次尝试：

1. `join(会话工作目录, raw)` —— 存在且是文件时采用。
2. 展开 `~` 为 `homedir()`，再经 `toHostWorkspacePath` 转成 Host 原生形式 —— 存在且是文件时采用。
3. 两步都失败：整次调用失败，错误信息含 `raw` 与两步尝试的路径。

输入为空字符串或全空白：判为不可用附件，错误码 `invalid-attachment`。

### 校验规则

| 规则 | 失败码 |
| --- | --- |
| 路径存在且是普通文件 | `attachment-not-found` |
| 文件大小不超过形态上限（图片 10 MB，文件 30 MB） | `attachment-too-large` |
| 数量不超过 10 个 | `too-many-attachments` |
| Windows 下文件名不含 `"`、`%`、`!`、`^`、`&`、`\|`、`<`、`>` 与换行 | `attachment-name-unsupported` |

校验在发出任何消息之前完成，任一附件失败即整次调用失败。

## 待发消息（Outgoing）

| 形态 | 来源 | CLI 参数 |
| --- | --- | --- |
| `post` | 文本模式正文，长度不超过 15 000 字符 | `im +messages-send --as bot --user-id <owner> --markdown -`，正文经 stdin |
| `interactive` | 卡片模式，或正文超长改发卡片 | `im +messages-send --as bot --user-id <owner> --msg-type interactive --content -` |
| `image` | 附件形态为图片 | `im +messages-send --as bot --user-id <owner> --image <name>`，cwd 为附件目录 |
| `file` | 附件形态为文件 | `im +messages-send --as bot --user-id <owner> --file <name>`，cwd 为附件目录 |

带 `reply_to` 时，以上四类的子命令换成 `im +messages-reply --as bot --message-id <reply_to>`，每条消息都回复同一条用户消息。

发送顺序：正文或卡片在前，附件按调用给出的顺序随后。第 i 条消息的幂等键为 `<baseKey>-<i>`，截断到 50 字符。

## 发送结果（NotifyResult）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `ok` | boolean | 是否全部发出 |
| `messageId` | string? | 第一条消息标识 |
| `messageIds` | string[]? | 每条消息的标识，按发送顺序 |
| `attachmentCount` | integer? | 已发出的附件条数 |
| `taskSessionId` | string? | 关联任务的会话标识 |
| `error.code` | string | 失败码 |
| `error.message` | string | 失败说明，含已发条数与第一条消息标识 |
| `error.sentCount` | integer? | 已发条数 |
| `error.firstMessageId` | string? | 第一条消息标识 |

## GUI 卡片数据（NotifyCardData）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `text` | string | 正文，纯附件通知为空字符串 |
| `summary` | string? | 卡片模式总结 |
| `taskId` | string? | 任务标识 |
| `sessionId` | string? | 任务会话标识 |
| `attachments` | string[]? | 附件文件名，来自调用参数 |

产出条件：正文非空，或附件列表非空。
# 契约：lark-cli 附件调用

插件只调用本机 `lark-cli`，不直接访问飞书 API。以下为附件消息的调用形状，正文与卡片调用保持现状。

## 图片附件

```text
cwd:  <附件所在目录>
argv: im +messages-send --as bot --user-id <owner> --image <name> --idempotency-key <key>
stdout: {"ok":true,"data":{"message_id":"om_..."}}
```

- `<name>` 是文件名，不带目录，满足 lark-cli 「相对当前工作目录且不逃逸」的约束。
- `<owner>` 是已绑定用户的 `open_id`。

## 文件附件

```text
cwd:  <附件所在目录>
argv: im +messages-send --as bot --user-id <owner> --file <name> --idempotency-key <key>
```

## 回复形态

带 `reply_to` 时，子命令与目标换成回复：

```text
cwd:  <附件所在目录>
argv: im +messages-reply --as bot --message-id <reply_to> --image <name> --idempotency-key <key>
argv: im +messages-reply --as bot --message-id <reply_to> --file <name> --idempotency-key <key>
```

## 失败处理

| 情形 | 插件行为 |
| --- | --- |
| CLI 退出码非 0 | 读 `{"ok":false,"error":{...}}` 的 message；首条消息失败时返回 `send-failed` 或 `reply-failed` |
| 已发出部分消息 | 结果带 `sentCount` 与 `firstMessageId`，错误信息说明只补发剩余部分 |
| 附件校验失败 | 在调用 CLI 之前返回 `attachment-not-found`、`attachment-too-large`、`too-many-attachments` 或 `attachment-name-unsupported` |

## 约束来源

- lark-cli 媒体参数只接受相对当前工作目录的路径，绝对路径与 `..` 被拒绝。
- 飞书开放平台限制：图片不超过 10 MB，文件不超过 30 MB。
- Windows 下参数经 `cmd.exe` 拼接，含 `"`、`%`、`!`、`^`、`&`、`|`、`<`、`>` 或换行的 token 被插件拒绝。
# Contract: lark_notify 的 lark-cli 调用

插件对 `lark-cli` 的两种调用形态。参数顺序在此固定，测试按此断言。

## 文本模式（正文不超过 15 000 字符）

```sh
lark-cli im +messages-send --as bot --user-id <open_id> --markdown - --idempotency-key <key>
```

带 `reply_to` 时首条改为：

```sh
lark-cli im +messages-reply --as bot --message-id <message_id> --markdown - --idempotency-key <key>
```

- 正文经 stdin 传入，内容为「任务名首行 + 空行 + Markdown 正文」或纯 Markdown 正文。
- 一次调用只给一个内容参数：`--markdown` 与 `--text` 互斥。

## 卡片模式与超长文本模式

```sh
lark-cli im +messages-send --as bot --user-id <open_id> --msg-type interactive --content - --idempotency-key <key>
```

- stdin 传入卡片 JSON 字符串。
- 卡片模式：`body.elements` 为单个 `collapsible_panel`，`expanded: false`。
- 超长文本模式：`body.elements` 为单个 `markdown` 元素，无 `collapsible_panel`。

## 返回与失败

- 成功：取 JSON envelope 的 `message_id`；多张卡片时取第一条。
- 第 n 条失败：返回 `send-failed`（首条）或 `reply-failed`（回复首条），消息里带已发送条数与第一条消息标识。

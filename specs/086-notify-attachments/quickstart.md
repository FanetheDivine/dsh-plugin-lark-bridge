# Quickstart: 通知发送附件

## 前置条件

- 本机 `lark-cli` 1.0.98 或更新版本，已完成 `auth status --verify` 检测。
- 桥接会话已绑定用户，`lark_notify` 在该会话可用。
- 飞书应用具备 `im:message:send_as_bot`。

## 验证命令

```sh
# 在仓库根目录（worktree 内）
pnpm install
pnpm format && pnpm check
pnpm test:code
```

## 场景 1：图片与文件各一个

准备文件：

```sh
mkdir -p <repo>/tmp-attachments
printf 'hello' > <repo>/tmp-attachments/notes.txt
```

在桥接会话里调用 `lark_notify`：

```json
{
  "text": "交付两个文件",
  "attachments": ["tmp-attachments/notes.txt", "tmp-attachments/screenshot.png"]
}
```

预期：

- 飞书先收到 Markdown 正文，随后收到一条图片消息与一条文件消息。
- 工具结果 `attachmentCount` 为 2，`messageIds` 有 3 项。
- GUI 通知卡片在任务行下方列出两个文件名。

## 场景 2：只发附件

```json
{ "attachments": ["~/reports/summary.pdf"] }
```

预期：`text` 可省略；飞书收到一条文件消息；GUI 仍产出通知卡片并列出文件名。

## 场景 3：路径写法混用

Windows 主机上依次试：

```json
{ "attachments": ["C:/repo/tmp-attachments/notes.txt"] }
{ "attachments": ["/c/repo/tmp-attachments/notes.txt"] }
{ "attachments": ["tmp-attachments/notes.txt"] }
```

预期：三种写法都能发出；前两种按完整路径解析，第三种按会话工作目录解析。

## 场景 4：不可用附件

```json
{ "text": "会被拒", "attachments": ["no-such-file.pdf"] }
```

预期：工具返回 `ok:false`，错误码 `attachment-not-found`，错误信息含原路径与两次解析结果；飞书没有收到 `会被拒`。

## 场景 5：超过数量上限

`attachments` 列 11 项。

预期：返回 `too-many-attachments`，不发出任何消息。

## 场景 6：回复某条消息

```json
{ "text": "答复", "reply_to": "om_xxx", "attachments": ["tmp-attachments/notes.txt"] }
```

预期：正文与文件都以 `om_xxx` 为回复目标，引用串里成组出现。

## 实机确认项

- 飞书侧图片与文件的实际展示形态。
- 文件名含中文与空格时的显示名。
- 超过 10 MB 图片与超过 30 MB 文件被拒的提示。
# Phase 1 数据模型：通知卡片附件链接

**Feature**: `specs/088-notify-attachment-link/spec.md`
**Date**: 2026-12-01

## 卡片数据

`NotifyCardData`（`src/client/notify-node.ts`）：

| 字段 | 类型 | 变化 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | 不变 | 正文或卡片模式的完整 Markdown |
| `summary` | `string?` | 不变 | 卡片模式总结 |
| `attachments` | `readonly string[]?` | 语义改为原始路径 | 调用参数里的附件路径，顺序即发送顺序 |
| `taskId` | `string?` | 不变 | 关联任务标识 |
| `sessionId` | `string?` | 不变 | 任务会话或历史来源会话标识 |

规则：

- 解析时跳过非字符串项、空白项与首尾空白。
- 列表为空时不写该字段。
- 文件名由 `fileNameOf(path)` 在渲染时取得，同时兼容 `/` 与 `\`。

## 渲染契约

附件行结构：

```text
footer.dsh-lark-notify-attachments[data-dsh-lark-notify-attachments]
├── span.dsh-lark-notify-session-label        「附件」
└── span.dsh-lark-notify-attachment-list
    └── button.dsh-lark-notify-attachment-link[data-dsh-lark-notify-attachment] × N
```

| 项 | 值 |
| --- | --- |
| 每行数量 | 每个附件一项 |
| 文本 | `fileNameOf(path)` |
| `title` | 原始路径 |
| `aria-label` | `<打开附件文案> <文件名>` |
| `type` | `button` |
| `onClick` | `openFile?.(path)` |
| `disabled` | `openFile` 缺席时为真 |

不变项：

- 附件行只在附件列表非空时渲染。
- 点击附件不改变卡片折叠状态，折叠开关仍只由 `dsh-lark-notify-head` 承担。
- 卡片其余区域（正文、任务行、会话行）保持当前结构。

## 状态转换

无新增状态。附件链接不持有状态，点击只发起一次宿主调用。

## 边界

| 情形 | 行为 |
| --- | --- |
| 同名附件两项 | 两条按钮各自持有路径，`key` 用路径 |
| 同一路径重复出现 | 两条按钮打开同一文件，宿主聚焦已打开的标签页 |
| 工作目录内相对路径 | 宿主按卡片所在会话工作目录解析 |
| 工作目录外绝对路径 | 宿主按原样解析 |
| 文件已被删除 | 宿主预览报告失败，卡片保持可读 |
| 能力缺席 | 按钮 `disabled`，名称以文本呈现 |
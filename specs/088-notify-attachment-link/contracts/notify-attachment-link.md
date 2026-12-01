# 契约：通知卡片附件链接

**Feature**: `specs/088-notify-attachment-link/spec.md`
**Date**: 2026-12-01

## 宿主属性契约

`NotifyCard` 从宿主 `conversation.chat.node` 槽位接收的属性子集：

| 属性 | 类型 | 必需 | 用途 |
| --- | --- | --- | --- |
| `node.data` | `NotifyCardData` | 是 | 卡片内容 |
| `openFile` | `(path: string) => void` | 否 | 打开附件；由宿主提供 |
| `useWorkspaces` | 宿主 Hook | 是 | 会话在工作区中的状态 |
| `openSession` | `(sessionId: string) => void` | 是 | 会话入口 |
| `t` | `(key: BridgeKey) => string` | 否 | 字典；缺席时用英文回退 |

约束：

- 插件不自行构造文件地址，也不调用右侧栏服务。
- 路径解析、右栏展开与标签页去重由宿主负责。

## DOM 标记契约

| 标记 | 元素 | 说明 |
| --- | --- | --- |
| `data-dsh-lark-notify-attachments` | `footer` | 附件行容器 |
| `data-dsh-lark-notify-attachment` | `button` | 一个附件链接，出现次数等于附件条数 |
| `class="dsh-lark-notify-attachment-link"` | `button` | 与会话链接共享样式 |

## 字典契约

| 键 | zh | en |
| --- | --- | --- |
| `notify.openAttachment` | `打开附件` | `Open attachment` |

用于附件链接的 `aria-label`，格式为 `<文案> <文件名>`。
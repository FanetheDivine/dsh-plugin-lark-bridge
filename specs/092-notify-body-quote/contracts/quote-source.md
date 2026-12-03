# 契约：正文选区来源标记

**Feature**: `specs/092-notify-body-quote/spec.md`
**Date**: 2026-12-03

## 宿主契约

宿主 `@deepseek-ai/dsh-client-ui-chat` 的选区识别规则：

| 规则 | 内容 |
| --- | --- |
| 来源定位 | `closest('[data-text-interaction-source]')`，选区两端必须解析到同一元素 |
| 归属范围 | 来源元素必须在 Chat 视图根节点内 |
| 可见性 | 来源元素及其祖先不得带 `hidden`、`inert`、`data-text-interaction-exclude`，计算样式不得为 `display: none` 或 `visibility: hidden` |
| 文本提取 | 按块边界投影可见文本，排除按钮、`aria-hidden` 装饰与数学公式副本 |
| 手势 | 选区变化与右键都触发；右键目标不得是按钮、输入框或可编辑元素 |

## DOM 标记契约

| 标记 | 元素 | 数量 | 说明 |
| --- | --- | --- | --- |
| `data-text-interaction-source=""` | `div.dsh-lark-notify-body` | 每张通知卡片 1 | 通知正文来源 |
| `data-text-interaction-source=""` | `div.dsh-lark-report-body` | 每张上报卡片 1 | 上报正文来源 |

不变项：

- 卡片头部按钮、任务行、会话行、附件行、任务简介、回执与文件行都不带该标记。
- 卡片根元素 `section` 不带该标记。
- 标记不改变类名、样式与布局。

## 引用插件契约

| 项 | 内容 |
| --- | --- |
| 提供方 | `@deepseek-ai/dsh-message-quotes` |
| 触发 | 选区非空且所在会话可写 |
| 按钮文案 | 引用文本 / Quote text |
| 插入内容 | 选中文本按行加 `> ` 前缀后交给输入框 |

插件不注册 `ctx.uiConversation.interactions`，也不调用输入框接口。
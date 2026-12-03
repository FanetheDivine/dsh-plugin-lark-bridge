# Phase 1 数据模型：通知与上报正文的选区来源

**Feature**: `specs/092-notify-body-quote/spec.md`
**Date**: 2026-12-03

## 渲染结构

通知卡片：

```text
section.dsh-lark-notify
├── button.dsh-lark-notify-head                 不含标记
├── div.dsh-lark-notify-body[data-text-interaction-source=""]   ← 唯一来源
│   └── MarkdownText
└── footer.dsh-lark-notify-meta                 不含标记
```

上报卡片：

```text
section.dsh-lark-report
├── button.dsh-lark-report-head                 不含标记
├── div.dsh-lark-report-body[data-text-interaction-source=""]   ← 唯一来源
│   └── MarkdownText
└── div.dsh-lark-report-files                   不含标记
```

## 属性

| 项 | 值 |
| --- | --- |
| 属性名 | `data-text-interaction-source` |
| 值 | 空字符串 |
| 出现次数 | 每张卡片 1 次 |
| 出现条件 | 正文非空且卡片展开时渲染正文容器的同时出现 |

## 状态转换

无新增状态。标记跟随正文容器的条件渲染出现与消失，折叠状态仍只由卡片头部切换。

## 边界

| 情形 | 行为 |
| --- | --- |
| 纯附件通知，正文为空 | 不渲染正文容器，卡片上没有来源 |
| 卡片收起 | 正文容器不渲染，没有来源 |
| 历史会话里的卡片 | 渲染走同一组件，标记同样出现 |
| 选区跨越正文与标题 | 选区两端不在同一来源，宿主不提供操作 |
| 选区落在正文的代码复制按钮上 | 宿主的可见文本投影排除按钮，正文仍可引用 |
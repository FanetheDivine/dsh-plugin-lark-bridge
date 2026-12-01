# Data Model: GUI 卡片 header 区域 hover 与收起热区调整

**Feature**: [spec.md](./spec.md)  
**Date**: 2026-12-01

本特性为纯前端样式与交互热区一致性调整，不引入持久化数据结构或协议字段变化。以下记录两类 GUI 卡片的视觉区块与样式状态关系。

## Entities & Visual Regions

### 1. ReportCard (`.dsh-lark-report`)

- **Container**: `.dsh-lark-report`
  - 外框：`border: 0.5px solid var(--dsw-alias-border-l1)`，`border-radius: var(--dsw-radius-lg)`，`overflow: hidden`
  - 默认底色：`background: var(--dsw-alias-markdown-code-block)`
  - 悬停行为：无整卡 `:hover` 变色，无容器级 `transition: background-color`
- **Header Hotzone**: `.dsh-lark-report-head` (`<button type="button" data-dsh-lark-report-toggle>`)
  - 构成：标题行（`.dsh-lark-report-head-row`）+ 展开态任务简介（`.dsh-lark-report-desc`，存在 `desc` 时）
  - 交互：`onClick` 切换 `expanded`，`cursor: pointer`，`:focus-visible` 内缩焦点环（`outline-offset: -2px`）
  - 悬停反馈：`transition: background-color 0.1s`；在 `@media (hover: hover)` 下 `.dsh-lark-report-head:hover` 背景切为 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))`；在 `@media (prefers-reduced-motion: reduce)` 下 `transition: none`
- **Non-Hotzone Regions** (分隔线下方):
  - `.dsh-lark-report-body`：Markdown 正文，无卡片折叠 hover，点击不折叠
  - `.dsh-lark-report-files`：附件列表，区域空白无卡片折叠 hover；内部 `.dsh-lark-report-file` 保留自身 `:not(:disabled):hover` 反馈

### 2. NotifyCard (`.dsh-lark-notify`)

- **Container**: `.dsh-lark-notify`
  - 外框：`border: 0.5px solid var(--dsw-alias-border-l1)`，`border-radius: var(--dsw-radius-lg)`，`overflow: hidden`
  - 默认底色：`background: var(--dsw-alias-markdown-code-block)`
  - 悬停行为：无整卡 `:hover` 变色，无容器级 `transition: background-color`
- **Header Hotzone**: `.dsh-lark-notify-head` (`<button type="button" data-dsh-lark-notify-toggle>`)
  - 构成：图标、文本模式标题或卡片模式总结、右侧箭头
  - 交互：`onClick` 切换 `expanded`，`cursor: pointer`，`:focus-visible` 内缩焦点环（`outline-offset: -2px`）
  - 悬停反馈：`transition: background-color 0.1s`；在 `@media (hover: hover)` 下 `.dsh-lark-notify-head:hover` 背景切为 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))`；在 `@media (prefers-reduced-motion: reduce)` 下 `transition: none`
- **Non-Hotzone Regions** (分隔线下方):
  - `.dsh-lark-notify-body`：Markdown 正文，无卡片折叠 hover，点击不折叠
  - `.dsh-lark-notify-meta`：常显任务/会话行，区域空白无卡片折叠 hover；内部 `.dsh-lark-notify-session-link` 保留自身点击跳转与下划线交互

## State Transitions

| 卡片 | 状态 | 下方可见区块 | Header 圆角表现（由容器 `overflow: hidden` 裁切） |
| --- | --- | --- | --- |
| `ReportCard` | 展开（有正文或附件） | body / files | 顶部两角圆角，底边齐平分隔线 |
| `ReportCard` | 折叠 | 无 | 四角圆角 |
| `NotifyCard` | 展开（无 meta） | body | 顶部两角圆角，底边齐平分隔线 |
| `NotifyCard` | 展开（有 meta） | body + meta | 顶部两角圆角，底边齐平分隔线 |
| `NotifyCard` | 折叠（无 meta） | 无 | 四角圆角 |
| `NotifyCard` | 折叠（有 meta） | meta | 顶部两角圆角，底边齐平分隔线 |

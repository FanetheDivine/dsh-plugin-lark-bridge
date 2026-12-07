# Phase 1 Data Model: lark_notify 卡片头部交互

**Feature**: `specs/096-notify-header-hotzone/spec.md` | **Date**: 2026-12-07

本特性不新增持久化数据。模型只描述卡片运行时的 UI 状态与点击归属。

## 卡片状态

| 字段 | 类型 | 取值 | 说明 |
| --- | --- | --- | --- |
| `expanded` | `boolean` | `true`（默认） | 正文展开状态；`data-expanded` 反映为 `"true"` / `"false"` |

状态转换：header 内任意位置点击取反；任务/会话链接点击不变；正文与 footer 点击不变。

## 点击归属

| 点击目标 | 归属 | 效果 |
| --- | --- | --- |
| 标题行（图标、标题或总结、chevron） | 折叠热区 | 切换 `expanded` |
| 「任务」/「会话」文本标签 | 折叠热区 | 切换 `expanded` |
| 「已结束」/「已归档」状态标签 | 折叠热区 | 切换 `expanded` |
| 只读任务/会话文本 | 折叠热区 | 切换 `expanded` |
| 头部行间空白 | 折叠热区 | 切换 `expanded` |
| 任务链接、会话链接 | 会话链接 | 调用 `openSession`，`expanded` 不变 |
| 正文 | 正文 | 无状态变化，可选中引用 |
| 附件 footer 与附件链接 | footer | 无状态变化，附件链接调用 `openFile` |

## 会话链接呈现

| 条件 | 元素 | 默认 | 悬停（`hover: hover`） | 键盘焦点 |
| --- | --- | --- | --- | --- |
| 目标会话可打开 | 链接按钮 | 无下划线，主色文字 | 下划线 | 焦点环 |
| 目标会话已归档、未知或任务已结束 | 只读文本 | 次级色，无下划线 | 无下划线 | 不适用 |

## header hover 呈现

| 区域 | 悬停背景 | 光标 |
| --- | --- | --- |
| header 整块（标题行 + 任务/会话行） | `--dsw-alias-turn-trigger-bg-hover`，回退 `--dsw-alias-interactive-bg-hover` | `pointer` |
| header 内的链接 | 与 header 同背景 | `pointer` |
| 正文与 footer | 无 | 保持现状 |

## 验证规则

- 链接、只读文本、状态标签必须位于 header 内，与标题行同属一个折叠热区。
- header 之外不得存在折叠触发点。
- 正文容器是唯一 `data-text-interaction-source`。
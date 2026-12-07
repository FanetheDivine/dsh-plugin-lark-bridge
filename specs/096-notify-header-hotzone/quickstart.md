# Quickstart: lark_notify 卡片头部整区热区与链接悬停下划线

**Feature**: `specs/096-notify-header-hotzone/spec.md` | **Date**: 2026-12-07

## 前置

- 在 `worktrees/096-notify-header-hotzone` 检出中工作。
- 依赖已安装：`pnpm install`。

## 验证命令

```bash
pnpm format && pnpm check
pnpm test:code
pnpm build && pnpm test:dist
```

`pnpm check` 与 CI 一致，包含 lint、类型检查与测试。

## 场景核对

1. **头部整区折叠**：渲染带任务行与会话行的通知卡片，依次点击标题行、「任务」标签、「会话」标签、「已结束」标签与任务行空白处；每次点击都切换 `data-expanded`。
2. **链接阻断**：点击任务链接与会话链接，`openSession` 被调用，`data-expanded` 保持原值。
3. **悬停反馈**：鼠标悬停 header 任意位置，整块背景高亮；悬停在链接上时背景保持并出现下划线。
4. **下划线默认态**：未悬停时任务/会话链接无下划线；附件链接保持常显下划线。
5. **触屏与键盘**：`hover: none` 环境下链接无下划线；Tab 到标题行按 Enter/Space 折叠，Tab 到链接按 Enter 只跳转。
6. **既有行为**：默认展开、任务/会话行收起后常显、状态标签、附件 footer、正文引用来源不变。

## 期望结果

- 行为断言与 CSS 文本断言全部通过。
- `dist` 构建产物包含更新后的 `client.css`，包装测试无回归。
- 文档与 CHANGELOG 已同步。
# Quickstart & Validation Guide: lark_notify 通知卡片 UI 改造

**Feature**: `095-lark-notify-ui`
**Date**: 2026-12-03

## Prerequisites

- 在 worktree `worktrees/095-lark-notify-ui` 中运行命令。
- 已安装项目依赖（`pnpm install` 已就绪）。

## Validation Commands

1. 格式化与核心检查（类型检查 + Biome lint + 代码单元测试）：
   ```sh
   pnpm format && pnpm check
   ```
2. 构建与打包产物回归测试（含 package-pack 测试）：
   ```sh
   pnpm full-check
   ```

## Key Verification Scenarios

1. **工具元数据持久化**（`tests/tools.test.ts`、`tests/notify-node.test.ts`）：
   - 带 `task_id` 成功发送后，`NotifyResult` 与 `output.presentationMeta` 同时包含 `taskSessionId` 与 `taskTitle`。
   - `buildNotifyNode` 正确解析 `taskTitle` 并兼容历史缺少 `taskTitle` 的事件。
2. **活跃任务查询路由与客户端控制器**（`tests/notify-tasks.test.ts`、`tests/routes.test.ts`、`tests/client.test.ts`）：
   - `GET /lark-bridge/tasks` 仅接受同源回环请求，返回 `{ available, tasks }`。
   - 台账不可用时 `available: false`，前端不误判任务为已结束。
3. **通知卡片 UI 与交互**（`tests/notify-card.test.ts`）：
   - 文本模式与卡片模式（含 `summary`）首次渲染均为默认展开。
   - 标题行下方展示「任务」行（`任务名称 任务id`）与「会话」行（`会话title 会话id`），位于正文分隔线上方，折叠正文时保持常显。
   - 活跃任务与活跃会话以链接按钮呈现，点击调用 `openSession` 且不改变折叠状态。
   - 已结束任务取消链接样式并渲染「已结束」Tag；已归档会话取消链接样式并渲染「已归档」Tag；任务未结束但会话已归档时任务行取消链接且不显示「已结束」Tag。
   - 底部 footer 仅承载附件列表且折叠时不收起；无附件时不渲染 footer。
   - 正文容器是唯一的 `data-text-interaction-source`。
   - 中英文文案（含 `notify.ended`）与英文回退全部通过校验。

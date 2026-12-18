# Quickstart: 移除 send_report 工具注入并更新提问拦截指引

## 前置条件

- Node.js >= 24.9.0、pnpm 11.7.0。
- 在当前 feature worktree 中已安装依赖（`pnpm install`）。

## 验证命令

```sh
pnpm format
pnpm check
pnpm build
```

说明：
- `pnpm check` 依次运行 `typecheck`、`biome check .` 与 `vitest run --project code`。
- `pnpm build` 构建全部后端与浏览器产物并运行 `vitest run --project dist`（覆盖 `dist/client.js` 契约与样式断言、`package-pack`、新鲜度校验）。

## 核心验证场景与预期结果

| 场景 | 验证方式 | 预期结果 |
| --- | --- | --- |
| V1 无 `send_report` 注册 | `tests/lark-super-agent-index.test.ts` | `lark-super-agent` 行加载后不向 `ctx.tools` 注册或包含 `send_report`；任意会话工具表不含 `send_report` |
| V2 提问拦截新指引 | `tests/managed-ask-guard.test.ts`、`tests/managed-task-rules.test.ts`、`tests/lark-super-agent-index.test.ts` | 被管理会话调用 `ask_user_question` 直接成功返回 `TASK_RULES_TEXT`；内容用英文明确告知最后一段文本反馈用户、提供充足背景与详细问题、结束本轮，且不含 `send_report`；取消已有等待返回更新后的 `ASK_BLOCKED_ERROR` 并排队一次提醒 |
| V3 统一 `progress` 自动上报 | `tests/managed-turn-report.test.ts`、`tests/lark-super-agent-reports.test.ts`、`tests/lark-super-agent-service.test.ts` | 轮次正常结束且无运行中子代理时统一以 `kind="progress"`、`origin="turn_end"` 存档并投递；`REPORT_KINDS` 仅含 `['progress']`；接管补发遵循同一规则 |
| V4 调度提示词与工具描述 | `tests/sa-dispatch.test.ts` | `SA_DISPATCH_PROMPT` 与 `session_manage`/`task_update` 不再提及 `send_report`；调度会话按报告正文判断 `waiting_user` 或 `in_progress`；重发请求要求任务会话直接回复 |
| V5 前端上报卡片清理 | `tests/client.test.ts`、`tests/card-styles.test.ts`、`tests/client-bundle.test.ts` | `dist/client.js` 仅注册 `lark-notify` 与 `lark-notify-result`，不再注册 `lark-report` 或 `lark-report-result`；不含 `.dsh-lark-report` 样式与 `report.*` 文案；`NotifyCard` 与配置页全部测试通过 |

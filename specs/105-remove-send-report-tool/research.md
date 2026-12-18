# Research: 移除 send_report 工具注入并更新提问拦截指引

## R-01 移除 `send_report` 注册后 `lark-super-agent` 行的 `tools` 依赖

- **Decision**: 删除 `src/lark-super-agent/managed/report-tool.ts`，移除 `applyManagedSessions` 中的 `AgentToolRegistry`、`ctx.tools.include` 与可见性同步监听，并同步移除 `src/lark-super-agent/index.ts` 与 `src/lark-super-agent/managed/index.ts` 对 `tools` 服务的 `inject` 声明。
- **Rationale**: `src/lark-super-agent/managed/index.ts` 中仅有 `ctx.tools.include(reportRegistry)` 访问 `ctx.tools` 服务实例；`tools/pre-execute`、`tools/execute`、`tools/post-execute` 均通过 Cordis 事件总线 `ctx.on(...)` 监听，与 `session/event`、`agent/pre-step`、`workspace/session-archived` 一致，不依赖 `inject = ['tools']`。`sa-dispatch` 子行自身独立声明了 `inject = ['larkSuperAgent', 'systemPrompt', 'tools']`，不受影响。
- **Alternatives Considered**: 保留 `export const inject = ['tools']`；拒绝原因：构成无用依赖，且其原注释明确只为 `send_report` 注册存在。

## R-02 取消 `kind` 分类并统一算作 `progress` 的内部模型与存储兼容

- **Decision**: 将 `REPORT_KINDS` 收缩为 `['progress'] as const`（`ReportKind = 'progress'`），`SendReportInput.kind` 改为可选并默认为 `'progress'`，`service.sendReport` 默认 `origin` 改为 `'turn_end'`；存档 front matter 仍写入 `kind: "progress"`、`<task_session_message>` 仍携带 `kind="progress"`；`ReportOrigin` 保留 `'send_report' | 'turn_end' | 'ask_intercept'` 以兼容历史存档类型。调度会话不再按 `kind` 判断任务状态，改为阅读报告正文自行判断 `in_progress` 或 `waiting_user`。
- **Rationale**: 满足 D-001「取消 `kind` 统一算作 `progress`」，彻底移除 `question` 分类分支与 `send_report` 校验残留；同时维持报告文件 front matter 与 `<task_session_message>` XML 属性结构稳定，历史存档无需迁移即可被调度会话正常读取。
- **Alternatives Considered**: 从报告 front matter 与 `<task_session_message>` 中彻底删除 `kind` 字段；拒绝原因：与用户「统一算作 progress」的表述不符，且会导致新旧报告格式分叉。

## R-03 `TurnReporter` 简化

- **Decision**: 从 `src/lark-super-agent/managed/turn-report.ts` 移除 `REPORT_TOOL = 'send_report'`、`TurnState.reported` 与 `tool/call` 拦截逻辑。只要轮次以 `reason.kind === 'completed'` 结束、最后助手文本非空且无运行中子代理，即统一投递 `{ kind: 'progress', text }`（`origin: 'turn_end'`）。
- **Rationale**: 不再注入 `send_report` 工具后，不存在同轮因模型已调用 `send_report` 而跳过自动上报的情形；提问被拦截的轮次同样依赖本轮结束时的自动上报把最后一段文本送达调度会话。
- **Alternatives Considered**: 保留 `reported` 占位字段；拒绝原因：死代码，违反最小改动与清理原则。

## R-04 删除前端 `send_report` 上报卡片的影响面

- **Decision**: 按 D-002 删除 `src/client/report-card.tsx`、`src/client/report-card.css`、`src/client/report-node.ts`、`tests/report-card.test.ts` 与 `tests/report-node.test.ts`；在 `src/client/index.ts` 移除 `registerReportDefinition` 与 `lark-report` 槽位注册；在 `src/client/locales.ts` 移除 12 个 `report.*` 键；同步更新 `tests/card-styles.test.ts`、`tests/client.test.ts`、`tests/client-bundle.test.ts`。
- **Rationale**: `NotifyCard`（`notify-card.tsx`、`notify-card.css`、`notify-node.ts`）与 `ReportCard` 完全独立，无共享源码导入；删除上报卡片不会影响 `lark_notify` 卡片、认证弹窗或配置页。`package.json` 的 `dsh.client.inject` 中的 `@deepseek-ai/dsh-client-ui-chat` 仍由 `NotifyCard` 使用，保持不变。
- **Alternatives Considered**: 保留 `report.*` 字典键避免类型变动；拒绝原因：会产生未使用的僵尸翻译键，违背彻底清理要求。

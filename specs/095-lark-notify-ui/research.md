# Research: lark_notify 通知卡片 UI 改造

**Feature**: `095-lark-notify-ui`
**Date**: 2026-12-03

## 1. 任务名称持久化与历史兼容

- **Decision**: 在 `NotifyResult` 增加可选字段 `taskTitle?: string`，`sendNotification` 在 `task !== undefined` 时返回 `taskTitle: task.title`，`buildNotifyTool` 的 `output.presentationMeta` 将非空 `taskSessionId` 与 `taskTitle` 一并写入 `tool/result.meta`。前端 `notify-node.ts` 新增 `taskTitle?: string` 于 `NotifyCardData`，优先读取 `meta.taskTitle`。
- **Rationale**: `sendNotification` 已通过 `resolveTask(taskId)` 取得 `task.title`，写入 `presentationMeta` 零额外 I/O 且随历史事件持久化；历史记录缺失 `meta.taskTitle` 时，`NotifyCard` 从实时活跃任务表补充标题或回退显示 `taskId`，无破坏性变更。
- **Alternatives Considered**:
  - 仅靠前端实时查询台账获取任务名称：已结束任务已从 `message-task-status.json` 迁入 `archive/<taskId>/task.json`，不持久化会导致归档任务卡片缺少名称或需要遍历整个 `archive/` 目录。

## 2. 实时任务活跃状态与最新标题查询通道

- **Decision**:
  1. 在 `src/notify-tasks.ts` 新增 `readActiveTasks(home?: string): Promise<ActiveTasksSnapshot>`，读取调度工作区 `message-task-status.json`，返回 `{ available: boolean; tasks: readonly ResolvedTask[] }`（调度工作区未配置、状态文件缺失或台账校验失败时返回 `{ available: false, tasks: [] }`，避免误判）。
  2. 在 `src/routes.ts` 新增同源只读路由 `GET /lark-bridge/tasks`，沿用 `rejectReason` 回环与同源/connection 校验，返回 `{ available, tasks }`（仅含 `id`、`title`、`sessionId`，不暴露工作区路径、用户消息或内部诊断信息）。
  3. 在 `src/client/api.ts` 新增 `fetchActiveTasks()`；在 `src/client/task-status-controller.ts` 维护 `ActiveTasksSnapshot` 的 `useSyncExternalStore` 订阅，只在存在订阅者（有通知卡片挂载）时启动轻量轮询，最后一个订阅者卸载或插件卸载时自动停止，避免无卡片时无谓请求。
- **Rationale**:
  - 路由安全边界与现有 `/lark-bridge/status` 保持一致（`GET` 只读、同源校验、回环校验、不泄露敏感字段）。
  - 区分 `available: false` 与 `available: true && !inList`：只有当 `available === true` 且 `taskId` 不在活跃任务集合中时才判定为「已结束」，杜绝初始化中、未配置工作区、台账损坏或网络失败时的误报。
  - 活跃任务在运行期间被 `task_update` 改名时，前端优先展示实时最新标题，未找到时使用持久化 `meta.taskTitle`，再回退仅显示 `taskId`。
- **Alternatives Considered**:
  - 把任务列表混入 `GET /lark-bridge/status`：会破坏 `BridgeStatus` 的类型契约与既有测试（`tests/routes.test.ts` 和 `tests/client.test.ts` 显式断言 `/lark-bridge/status` 只返回 5 个连接状态字段）。

## 3. 前端实时读取会话标题

- **Decision**:
  - 宿主 `dsh-client-ui-renderer` 的 `standardKit` 通过 `GlobalStandardProps` 注入 `useWorkspaces` 与 `useSessions`。由于本插件未直接依赖 `@deepseek-ai/dsh-client-ui-session` 声明类型，在 `NotifyCardProps` 中将 `useSessions` 声明为结构化最小可选类型 `((selector: (state: SessionListSnapshotLike) => T) => T) | undefined`，运行时消费宿主全局注入的 `useSessions`。
  - 取标题逻辑：读取 `state.byId[sessionId]` 的 `title`（优先）或 `displayTitle`；裁剪空白后，若为空或等于 `sessionId`，则视为无独立会话标题，仅显示 `sessionId`；否则显示 `${sessionTitle} ${sessionId}`。
- **Rationale**:
  - 不需要新增 `@deepseek-ai/dsh-client-ui-session` 包依赖（满足宪章 I 与最小依赖原则）。
  - 兼容宿主运行时注入与单元测试独立渲染（`useSessions` 缺席时优雅回退仅显示 `sessionId`）。
- **Alternatives Considered**:
  - 新增 `@deepseek-ai/dsh-client-ui-session` devDependency：仅为一个 `SessionListState` 最小形状增加包依赖且需修改 `pnpm-workspace.yaml` 与 `package.json`，收益低。

## 4. 卡片 DOM 结构、交互与无障碍语义

- **Decision**:
  - `<section class="dsh-lark-notify" data-dsh-lark-notify-card="" data-expanded={expanded ? 'true' : 'false'}>`
  - 默认展开：`useState(true)`（文本模式与卡片模式均默认展开）。
  - **Header 区（正文分隔线上方）**：
    1. `<button type="button" class="dsh-lark-notify-head" data-dsh-lark-notify-toggle="" ...>`：顶部标题折叠热区，文本模式显示「通知」，卡片模式显示 `summary`，点击仅切换正文展开/收起。
    2. 若 `taskId !== undefined || sessionId !== undefined`，紧跟在标题行下方、正文分隔线上方渲染 `<div class="dsh-lark-notify-header-meta">`（常显，不随正文折叠收起）：
       - 「任务」行（`data-dsh-lark-notify-task=""`）：
         - 标签：`<span class="dsh-lark-notify-session-label">{translate(t, 'notify.task')}</span>`
         - 文案：`resolvedTaskTitle ? `${resolvedTaskTitle} ${taskId}` : taskId`
         - 可点击条件：`!taskEnded && canOpenTask`（任务未结束且目标会话在工作区中且未归档）→ 渲染 `<button class="dsh-lark-notify-session-link" data-dsh-lark-notify-task-link="" onClick={() => openSession(taskTargetSessionId)}>`；否则渲染只读 `<span class="dsh-lark-notify-session-id">`。
         - 若 `taskEnded` 为真，行尾渲染 `<span class="dsh-lark-notify-ended" data-dsh-lark-notify-ended=""><Tag tone="neutral">{translate(t, 'notify.ended')}</Tag></span>`。
       - 「会话」行（`data-dsh-lark-notify-session=""`）：
         - 标签：`<span class="dsh-lark-notify-session-label">{translate(t, 'notify.session')}</span>`
         - 文案：`resolvedSessionTitle ? `${resolvedSessionTitle} ${sessionId}` : sessionId`
         - 可点击条件：`canOpen`（会话在工作区中且未归档）→ 渲染 `<button class="dsh-lark-notify-session-link" data-dsh-lark-notify-session-link="" onClick={() => openSession(sessionId)}>`；否则渲染只读 `<span class="dsh-lark-notify-session-id">`。
         - 若 `sessionState === 'archived'`，行尾渲染 `<span class="dsh-lark-notify-archived" data-dsh-lark-notify-archived=""><Tag tone="neutral">{translate(t, 'notify.archived')}</Tag></span>`。
  - **正文区**：`expanded && text.trim() !== ''` 时渲染 `<div class="dsh-lark-notify-body" data-text-interaction-source="">`，使用 `<MarkdownText text={text} labels={labels} variant="compact" />`。
  - **Footer 区**：仅当 `attachmentPaths.length > 0` 时渲染 `<footer class="dsh-lark-notify-meta">`，内部包含附件列表（`data-dsh-lark-notify-attachments=""`），折叠时不收起。
- **Rationale**:
  - 完整满足用户期望布局与交互语义。
  - 标题行单独是 `<button>`，避免 `<button>` 内嵌 `<button>` 的非法 HTML，点击任务/会话链接不触发折叠。
  - 正文区依然是唯一的 `data-text-interaction-source`。

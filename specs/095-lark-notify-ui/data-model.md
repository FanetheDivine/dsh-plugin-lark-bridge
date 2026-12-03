# Data Model: lark_notify 通知卡片 UI 改造

**Feature**: `095-lark-notify-ui`
**Date**: 2026-12-03

## 1. NotifyResult（工具返回值，`src/tools.ts`）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `ok` | `boolean` | 是 | 是否发送成功 |
| `messageId` | `string` | 否 | 第一条消息 ID |
| `messageIds` | `readonly string[]` | 否 | 含附件时全部消息 ID |
| `attachmentCount` | `number` | 否 | 已发送附件条数 |
| `taskSessionId` | `string` | 否 | 解析出的任务会话 ID（仅供界面元数据） |
| `taskTitle` | `string` | 否 | 解析出的任务标题（仅供界面元数据） |
| `error` | `object` | 否 | 失败详情 |

## 2. PresentationMeta（`tool/result.meta`，`src/tools.ts`）

仅在 `result.ok === true` 时写入非空字段：

```ts
{
  taskSessionId?: string;
  taskTitle?: string;
}
```

## 3. NotifyCardData（前端节点数据，`src/client/notify-node.ts`）

| 字段 | 类型 | 必填 | 来源 |
| --- | --- | --- | --- |
| `text` | `string` | 是 | `tool/call` 的 `text` |
| `summary` | `string` | 否 | `mode === 'card'` 时的 `summary` |
| `attachments` | `readonly string[]` | 否 | `tool/call` 的 `attachments` |
| `taskId` | `string` | 否 | `tool/call` 的 `task_id` |
| `taskTitle` | `string` | 否 | `tool/result.meta.taskTitle` |
| `sessionId` | `string` | 否 | `tool/result.meta.taskSessionId ?? meta.sessionId` |

## 4. ActiveTasksSnapshot（活跃任务快照，`src/notify-tasks.ts` & `src/client/api.ts`）

```ts
export interface ActiveTaskSummary {
  readonly id: string;
  readonly title: string;
  readonly sessionId: string;
}

export interface ActiveTasksSnapshot {
  /** 调度工作区已配置且台账校验通过时为 true；为 false 时不判定任何任务为已结束。 */
  readonly available: boolean;
  readonly tasks: readonly ActiveTaskSummary[];
}
```

## 5. 前端派生展示状态（`src/client/notify-card.tsx`）

### 任务行状态推导

- `liveTask = activeTasks.available ? activeTasks.tasks.find((item) => item.id === taskId) : undefined`
- `taskEnded = taskId !== undefined && activeTasks.available && liveTask === undefined`
- `displayTaskTitle = nonEmpty(liveTask?.title) ?? nonEmpty(taskTitle)`
- `taskDisplayText = displayTaskTitle !== undefined ? `${displayTaskTitle} ${taskId}` : taskId`
- `taskTargetSessionId = sessionId ?? liveTask?.sessionId`
- `canOpenTask = !taskEnded && taskTargetSessionId !== undefined && isSessionActive(taskTargetSessionId)`

### 会话行状态推导

- `rawSessionTitle = sessionSummary?.title ?? sessionSummary?.displayTitle`
- `sessionTitle = nonEmpty(rawSessionTitle) && rawSessionTitle.trim() !== sessionId ? rawSessionTitle.trim() : undefined`
- `sessionDisplayText = sessionTitle !== undefined ? `${sessionTitle} ${sessionId}` : sessionId`
- `sessionState`: `'active' | 'archived' | 'missing' | 'unassociated'`（来自 `useWorkspaces`）
- `canOpen = sessionState === 'active'`

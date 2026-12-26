# Data Model: 升级插件至 DSH 0.4.0-alpha.2

## Entities & Interfaces

### 1. `ArchiveNotice`（`src/lark-super-agent/archive-notices.ts`）

表示持久化在 `archive-notices.json` 中待注入调度会话的会话结束通知：

- `id: string`（必填，`<taskId>:<time>`）
- `taskId: string`（必填，非空字符串）
- `sessionId: string`（必填，非空字符串）
- `time: string`（必填，可解析的带本机时区偏移 ISO 时间）
- `reason?: 'session_archived' | 'session_missing'`（可选；缺省等价于 `'session_archived'`）

**Validation Rules**:
- `ArchiveNotice.reason` 若在反序列化 JSON 中存在，MUST 为 `'session_archived'` 或 `'session_missing'`；出现其他非 `undefined` 值时该条记录视为无效并被 `isNotice` 过滤丢弃。
- `ArchiveNotice.reason` 缺省时保留为 `undefined`，向下兼容既有 `archive-notices.json` 记录。

**State Transitions**:
- `workspace/session-archived` (`{ sessionId }`) -> `SuperAgentService.notifyArchived(sessionId)` -> 任务以 `session_archived` 归档 -> 追加无 `reason`（或 `session_archived`）的 `ArchiveNotice`。
- `workspace/session-deleted` (`{ sessionIds }`) -> `SuperAgentService.notifyDeleted(sessionId)` -> 任务以 `session_missing` 归档 -> 追加 `reason: 'session_missing'` 的 `ArchiveNotice`。
- 调度会话 `agent/pre-step` 扫描事件日志发现 `<task_session_archived id="...">` 后，从 `archive-notices.json` 清除对应条目。

### 2. `LarkSuperAgentService`（`src/lark-super-agent/api.ts`）

- 新增方法 `notifyDeleted(sessionId: string): Promise<void>`。
- 会话不存在未结束任务或 `workspaceRoot` 为 `null` 时静默返回，不抛出异常。

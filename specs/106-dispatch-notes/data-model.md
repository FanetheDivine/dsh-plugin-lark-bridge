# Data Model: 调度会话笔记系统

**Feature**: `feat/106-dispatch-notes` | **Date**: 2026-12-19

## 文件布局（调度工作区根目录）

| 路径 | 写入者 | 说明 |
| --- | --- | --- |
| `dispatch-notes.json` | `NotesStore`（经 `dispatch_note_*`、`endTask`、`restoreTask`） | 当前仍生效的调度笔记台账，每次变更限定路径 git 提交 |
| `archive/<taskId>/notes.json` | `NotesStore.endTask` | 任务归档时迁入的该任务关联 `task_note` 快照（无关联笔记时不创建） |

## 实体定义

### `DispatchNoteKind`

```ts
export const DISPATCH_NOTE_KINDS = ['pending_task', 'task_note', 'global_note'] as const;
export type DispatchNoteKind = (typeof DISPATCH_NOTE_KINDS)[number];
```

| 取值 | 含义 | `taskId` | `workspaceId` | `trigger` | `messageId` | 随任务归档/恢复 |
| --- | --- | --- | --- | --- | --- | --- |
| `pending_task` | 用户指派但暂不能立刻创建的任务 | 禁止 | 可选 | 可选 | 可选 | 否 |
| `task_note` | 针对特定活跃任务的特殊要求、延迟指令或给调度会话的说明 | 必填（须为未结束任务） | 禁止 | 可选 | 可选 | 是 |
| `global_note` | 全局或跨任务调度策略与备忘（如 429 处理规则） | 禁止 | 禁止 | 可选 | 可选 | 否 |

### `DispatchNote`

| 字段 | 类型 | 校验规则 |
| --- | --- | --- |
| `id` | `string`（只读） | `/^note-\d{14}-[0-9a-f]{4}$/`，台账内唯一 |
| `kind` | `DispatchNoteKind` | `'pending_task' \| 'task_note' \| 'global_note'` |
| `title` | `string` | 非空单行文本（自动 trim，不含 `\r`/`\n`） |
| `content` | `string` | 非空文本，允许多行 |
| `taskId` | `string \| undefined` | 仅 `task_note` 必填，匹配 `/^task-\d{14}-[0-9a-f]{4}$/`；创建时须存在于当前未结束任务台账 |
| `workspaceId` | `string \| undefined` | 仅 `pending_task` 可选，非空单行文本 |
| `trigger` | `string \| undefined` | 可选，非空文本（允许多行） |
| `messageId` | `string \| undefined` | 可选，非空单行文本 |
| `createdAt` | `string`（只读） | 带本机时区偏移的 ISO 8601 时间 |
| `updatedAt` | `string` | 带本机时区偏移的 ISO 8601 时间 |

### `DispatchNotesState`

```ts
export interface DispatchNotesState {
  version: 1;
  notes: DispatchNote[];
  invalid?: true;
}
```

- 文件缺失：`{ version: 1, notes: [] }`。
- JSON 解析失败、zod 校验失败、存在重复 `id` 或字段组合违反 `kind` 约束：`{ version: 1, notes: [], invalid: true }`。

## 状态转换与容错规则

1. **创建（`createDispatchNote`）**：
   - `task_note` 必须先读取 `message-task-status.json`（校验无效时报错），确认目标 `taskId` 存在且未结束。
   - 若 `dispatch-notes.json` 处于 `invalid: true`，重置为空台账后写入新条目（与 `createTask` / `setWorkspaceNote` 一致）。
   - 原子写盘并提交 `lark-super-agent: add dispatch note <noteId>`。
2. **更新（`updateDispatchNote`）**：
   - `dispatch-notes.json` 处于 `invalid: true` 时抛出明确校验错误，拒绝返回 `note not found`。
   - 不允许修改 `id`、`kind` 与 `taskId`。
   - `workspaceId` 仅允许在 `pending_task` 上修改（其他类型传入非空值报错）；`workspaceId` / `trigger` / `messageId` 传 `""`（空串或纯空白）表示清除该可选字段。
   - 原子写盘并提交 `lark-super-agent: update dispatch note <noteId>`。
3. **删除/结清（`removeDispatchNote`）**：
   - `dispatch-notes.json` 处于 `invalid: true` 时抛出明确校验错误。
   - 条目不存在时返回 `{ noteId, removed: false }`，不写盘也不提交。
   - 存在时移除、原子写盘并提交 `lark-super-agent: remove dispatch note <noteId>`。
4. **任务归档联动（`endTask`）**：
   - 在同一 `runSerial` 队列内读取 `dispatch-notes.json`。
   - 台账无效时跳过笔记迁移并继续完成任务归档（避免损坏的笔记文件阻断任务结束）。
   - 找出全部 `kind === 'task_note' && taskId === task.id` 的条目；数量 > 0 时写入 `archive/<taskId>/notes.json`，从 `dispatch-notes.json` 删除对应条目，并将两份文件路径纳入同一次 `commitFilesInQueue`。
5. **任务恢复联动（`restoreTask`）**：
   - 在同一 `runSerial` 队列内检查 `archive/<taskId>/notes.json` 是否存在。
   - 不存在（如历史归档或该任务无笔记）时跳过。
   - 存在时先校验归档笔记格式与活跃 `dispatch-notes.json` 有效性，并检查 `id` 冲突；任一检查失败在修改任何文件前直接抛错。
   - 校验通过后将归档笔记追加回活跃 `dispatch-notes.json`，随归档目录删除一起纳入同一次 `commitFilesInQueue`。

## 注入块格式（`<dispatch_notes_snapshot>`）

- 消息来源：`source: { kind: 'lark-dispatch-notes' }`。
- 结构：

```xml
<dispatch_notes_snapshot>
<note id="…" kind="pending_task|task_note|global_note" title="…" [taskid="…"] [workspace="…"] [trigger="…"] [message_id="…"] updated_at="…">
…
</note>
<instructions>Active dispatch notes from dispatch-notes.json. Use dispatch_note_list when you need the latest notes in later turns, and keep notes updated with dispatch_note_* tools.</instructions>
</dispatch_notes_snapshot>
```

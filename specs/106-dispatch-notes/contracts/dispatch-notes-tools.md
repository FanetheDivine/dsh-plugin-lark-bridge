# Contract: Dispatch Notes Tools & Service Interface

**Feature**: `feat/106-dispatch-notes` | **Date**: 2026-12-19

## `SA-调度会话` 专属工具（`src/sa-dispatch/tools.ts`）

所有工具参数均由 `defineTool` 声明并校验，非法参数抛出 `ToolArgsError`；输出渲染为 JSON 文本。

### 1. `dispatch_note_list`

- **Description**: `List active dispatch notes (pending tasks, task-scoped notes, and global notes). Optionally filter by kind or task_id.`
- **Parameters**:
  - `kind?`: `'pending_task' | 'task_note' | 'global_note'`
  - `task_id?`: `string`
- **Output**:
  ```json
  {
    "notes": [
      {
        "id": "note-20261219050000-a1b2",
        "kind": "task_note",
        "title": "429 retry rule",
        "content": "Wait 3 minutes and retry up to 3 times.",
        "taskId": "task-20261219040000-c3d4",
        "trigger": "On 429 failure",
        "messageId": "om_123",
        "createdAt": "2026-12-19T05:00:00.000+08:00",
        "updatedAt": "2026-12-19T05:00:00.000+08:00"
      }
    ],
    "invalid": false
  }
  ```
  - 台账损坏时 `invalid: true` 且 `notes: []`，同时附带 `warning` 字符串说明台账未通过校验。

### 2. `dispatch_note_add`

- **Description**: `Add a dispatch note to dispatch-notes.json: a pending task that cannot be created yet, a task-scoped requirement/deferred instruction/memo, or a global operational rule (such as 429 handling).`
- **Parameters**:
  - `kind` (required): `'pending_task' | 'task_note' | 'global_note'`
  - `title` (required): `string`（非空单行）
  - `content` (required): `string`（非空，允许多行）
  - `task_id?`: `string`（`task_note` 必填且须为未结束任务；其余类型不得传入）
  - `workspace_id?`: `string`（仅 `pending_task` 可选；其余类型不得传入）
  - `trigger?`: `string`（可选，触发或解锁条件）
  - `message_id?`: `string`（可选，用户飞书消息 id）
- **Output**:
  ```json
  { "noteId": "note-20261219050000-a1b2", "kind": "pending_task" }
  ```

### 3. `dispatch_note_update`

- **Description**: `Update an active dispatch note: its title, content, workspace_id, trigger, or message_id. Pass an empty string for workspace_id, trigger, or message_id to clear it.`
- **Parameters**:
  - `note_id` (required): `string`
  - `title?`: `string`
  - `content?`: `string`
  - `workspace_id?`: `string`（仅 `pending_task` 可用；空串清空）
  - `trigger?`: `string`（空串清空）
  - `message_id?`: `string`（空串清空）
  - 至少提供一个更新字段，否则抛出 `ToolArgsError`。
- **Output**:
  ```json
  { "noteId": "note-20261219050000-a1b2", "updatedAt": "2026-12-19T05:05:00.000+08:00" }
  ```

### 4. `dispatch_note_remove`

- **Description**: `Remove a resolved, completed, or cancelled dispatch note from dispatch-notes.json.`
- **Parameters**:
  - `note_id` (required): `string`
- **Output**:
  ```json
  { "noteId": "note-20261219050000-a1b2", "removed": true }
  ```

## `LarkSuperAgentService` 扩展接口（`src/lark-super-agent/api.ts`）

```ts
listDispatchNotes(filter?: {
  kind?: DispatchNoteKind;
  taskId?: string;
}): Promise<{ notes: DispatchNote[]; invalid?: true }>;
addDispatchNote(input: CreateDispatchNoteInput): Promise<{ noteId: string; kind: DispatchNoteKind }>;
updateDispatchNote(input: UpdateDispatchNoteInput): Promise<{ noteId: string; updatedAt: string }>;
removeDispatchNote(noteId: string): Promise<{ noteId: string; removed: boolean }>;
```

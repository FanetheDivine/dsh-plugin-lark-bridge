# Data Model: 升级插件至 DSH 0.4.0-alpha.1

## Entities & Interfaces

### 1. `WorkspaceLike` & `WorkspaceRegistryLike`（`src/lark-super-agent/api.ts`）

- **WorkspaceLike**：
  - `id: unknown`（工作区唯一标识）
  - `defaultEnvironmentId?: unknown`（工作区默认环境标识）
- **WorkspaceRegistryLike**：
  - `get?(id: unknown): WorkspaceLike | undefined`
  - `list?(): Iterable<WorkspaceLike>` / `workspaces?()` / `entries?()`
  - `environments?: { mainDirectory?(id: unknown): string }`
  - `resolveBySession?(sessionId: unknown): WorkspaceLike | undefined`
  - `archivedSessionIds?: readonly string[]`
  - `archiveSession?`、`unarchiveSession?`、`pinSession?`

**Validation Rules**:
- `registeredWorkspace(workspaceId)` 查找 `workspace.id === workspaceId` 的记录后，读取 `workspace.defaultEnvironmentId` 并调用 `registry.environments?.mainDirectory?.(defaultEnvironmentId)`。
- 若注册表缺失、找不到对应工作区、`defaultEnvironmentId` 非非空字符串、`mainDirectory()` 抛错或返回空白字符串，则抛出明确 `Error`。
- `workspaceOf(sessionId, cwd)` 优先使用 `registry.resolveBySession?.(sessionId)` 取回 `workspace.id`；若返回 `undefined`，遍历工作区并以 `environments.mainDirectory()` 归一化后匹配 `cwd`。

### 2. `WorkspaceSelection`（`src/workspace.ts`）

**State Transitions**:
- **Resolved**：`resolve()` 成功解析且 `revision` 与 `workspaceRoot` 仍为最新，记录 `selectedRoot` 与 `selectedWorkspace`（包含 `id` 与 `defaultEnvironmentId`）。
- **Invalidated**：`invalidate(change)` 收到以下任一 `domain: 'workspace'` 变更事件时调用 `reset()` 清空缓存：
  1. `table === 'workspaces'`、`operation === 'deleted'`、`key === this.currentId`
  2. `table === 'environments'`、`operation === 'updated' || operation === 'deleted'`、`key === this.selectedWorkspace?.defaultEnvironmentId`

### 3. `ModelSelect` 投影属性（`src/client/config-page.tsx`, `src/client/task-model-field.tsx`）

- 在插件配置页场景下传入 `useProjection={emptyModelProjection}`，函数固定返回 `undefined`，满足 `ModelSelect` 对 `useProjection('agentTeam', ...)` 的运行时调用约定而不渲染会话级 Agent Team 标识。

# Contract: `session_fork` Tool (`sa-dispatch`)

## Registration

- **Row**: `sa-dispatch` (`src/sa-dispatch/index.ts`)
- **Required host service**: `sessionController`（提供 `forkSession` 方法）
- **Tool name**: `session_fork`

## Input Schema

| Field | Type | Required | Validation | Description |
| --- | --- | --- | --- | --- |
| `session_id` | `string` | Yes | `trim()` 后非空；空白字符串抛出 `ToolArgsError` | 待 Fork 的源会话 ID |

不包含 `title` 或其他参数。

## Execution Behavior

1. 校验 `args.session_id` 为非空字符串并修剪首尾空白；失败时抛出 `ToolArgsError`。
2. 若 `exec.signal?.aborted` 为真，立即中止并抛出 `exec.signal.reason`（或 `AbortError`）。
3. 调用 `sessionController.forkSession(sessionId, () => ({ cut: { kind: 'latest-started' } }))`：
   - 直接在源会话最后一条已存储事件分叉，运行中或失败的开放轮次由宿主自动闭合。
   - 不唤醒、不修改、不中断源会话。
   - 不调用 `larkSuperAgent.createTask` 或 `larkSuperAgent.manageSession`。
4. 宿主调用成功则返回 `{ sessionId: result.sessionId }`。
5. 宿主调用失败时（例如 `session/not-found`、`session/fork-unavailable`）抛出包含可读失败原因的 `Error`。

## Output Schema

```json
{
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "sessionId": { "type": "string", "required": true }
  }
}
```

- **Render text**: `forked session <newSessionId> from <sourceSessionId>`
- 不附带任何非末尾分叉提醒字段或状态警告字段。

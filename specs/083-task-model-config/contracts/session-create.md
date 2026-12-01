# Contract: `session_create` 与「调度会话」配置页

**Date**: 2026-12-01  
**Spec**: [spec.md](../spec.md)

## 1. `session_create` 工具契约 (`src/sa-dispatch/session-create.ts`)

### 参数列表

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `workspace_id` | `string` | 否 | 与 `cwd` 互斥；必须已登记工作区笔记 |
| `cwd` | `string` | 否 | 与 `workspace_id` 互斥 |
| `task_type` | `string` | 否 | `'common'`、`'complex'` 或空串/省略（按 `defaultTaskType` 解析对应模型与预设）；其他值抛 `ToolArgsError` |
| `agent_preset` | `string` | 否 | 显式覆盖任务类型预设；除非用户明确指定预设，否则省略或传空 |
| `provider` | `string` | 否 | 与 `model` 成对，覆盖任务类型模型；除非用户明确指定，否则省略 |
| `model` | `string` | 否 | 与 `provider` 成对，覆盖任务类型模型；除非用户明确指定，否则省略 |
| `effort` | `string` | 否 | 依赖 `provider` + `model`；除非用户明确指定，否则省略 |
| `title` | `string` | 是 | 任务显示标题 |
| `prompt` | `string` | 是 | 任务首条消息 |
| `message_id` | `string` | 否 | 可选远程消息 id |

### 预设与模型解析优先级

1. **预设解析**：
   - 显式 `agent_preset` 非空（trim 后）：直接透传给 `sessionController.create({ agentPreset })`，不查 `agentPresets` 名册，不调用 `service.taskPreset`；无效或损坏时由宿主 `sessionController.create` 报错，不回退。
   - 显式 `agent_preset` 省略或为空串：调用 `service.taskPreset(taskType)` 获取配置预设。
     - 若配置为空：省略 `agentPreset`（宿主默认）。
     - 若配置非空：经 `agentPresets.list()` 检查存在且未损坏（`broken === undefined`）；可用则传给宿主，不可用时（`agentPresets` 存在时）记警告并省略 `agentPreset`（宿主默认），不在 `common`/`complex` 间回退。
2. **模型解析**（与预设独立）：
   - 显式 `provider`/`model`/`effort`：成对校验并通过 `llm.resolveCallConfig` 校验，失败抛错且不创建会话。
   - 显式未传：调用 `service.taskModel(taskType)`，非空时经 `llm.resolveCallConfig` 校验；不可用或 `llm` 缺失时记警告并回退宿主默认，不在 `common`/`complex` 间回退。

### 返回值

保持既有返回结构不变：

```json
{
  "sessionId": "<string>",
  "taskId": "<string>",
  "agentPreset": "<optional string>",
  "title": "<string>",
  "prompted": true
}
```

## 2. `SA_DISPATCH_PROMPT` 契约 (`src/sa-dispatch/prompt.ts`)

`## Start a task` 小节更新为明确约束：

- 除非用户明确要求任务类型（`common` 或 `complex`）、特定预设或特定模型，否则始终传空 `task_type` 并省略 `agent_preset`、`provider`、`model` 与 `effort`。

## 3. 「调度会话」配置页结构 (`src/client/task-config.tsx`)

渲染两个任务分组（顺序：`common`、`complex`）：

- 分组容器：`data-dsh-lark-task-group="common"` / `"complex"`
  - 标题行：组标题（「普通任务」/「复杂任务」，英文 `Common task` / `Complex task`）+ `Pill` 默认切换按钮（`data-dsh-lark-default-task-type="common"` / `"complex"`，文案「默认」/「设为默认」）
  - 模型子项：`data-dsh-lark-config-model="common"` / `"complex"`，含标签「模型」（`Model`）、`ModelSelect`、说明文案
  - 预设子项：`data-dsh-lark-config-preset="common"` / `"complex"`，含标签「预设」（`Preset`）、`PresetSelect`、说明文案
- 保存与放弃仍由外层 `SettingsForm` 统一管理。

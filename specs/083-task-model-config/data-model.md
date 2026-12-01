# Data Model: 普通任务与复杂任务的模型及预设配置

**Date**: 2026-12-01  
**Spec**: [spec.md](./spec.md)

## 1. 任务类型枚举 (`TaskType`)

| 值 | 含义 | 配置字段前缀 |
| --- | --- | --- |
| `'common'` | 普通任务（初始默认） | `commonTask` |
| `'complex'` | 复杂任务 | `complexTask` |

## 2. `lark-super-agent` 行配置 (`src/lark-super-agent/config.ts`)

全部字段为 `.volatile()`，保存后原地热重载生效。

| 字段名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `commonTaskProvider` | `Volatile<string>` | `''` | 普通任务模型 provider，与 `commonTaskModel` 成对 |
| `commonTaskModel` | `Volatile<string>` | `''` | 普通任务模型 id，与 `commonTaskProvider` 成对 |
| `commonTaskEffort` | `Volatile<string>` | `''` | 普通任务推理等级，仅在模型成对时生效 |
| `commonTaskPreset` | `Volatile<string>` | `''` | 普通任务预设 id；空值跟随宿主默认 |
| `complexTaskProvider` | `Volatile<string>` | `''` | 复杂任务模型 provider，与 `complexTaskModel` 成对 |
| `complexTaskModel` | `Volatile<string>` | `''` | 复杂任务模型 id，与 `complexTaskProvider` 成对 |
| `complexTaskEffort` | `Volatile<string>` | `''` | 复杂任务推理等级，仅在模型成对时生效 |
| `complexTaskPreset` | `Volatile<string>` | `''` | 复杂任务预设 id；空值跟随宿主默认 |
| `defaultTaskType` | `Volatile<TaskType>` | `'common'` | 默认任务类型；`task_type` 省略或为空时生效 |

移除字段：`taskPreset`（不迁移，旧配置中的未知键由 Schema 忽略）。

## 3. 服务接口 (`src/lark-super-agent/api.ts`)

`LarkSuperAgentService`：

- `readonly taskModel: (taskType?: TaskType) => ModelSelection | undefined;`
- `readonly taskPreset: (taskType?: TaskType) => string;`

读取规则（`src/lark-super-agent/task-model.ts`）：

- `readDefaultTaskType(config)`：仅值为 `'complex'` 时返回 `'complex'`，其余返回 `'common'`。
- `readTaskModel(config, taskType?)`：按 `taskType ?? readDefaultTaskType(config)` 读取对应前缀的 `Provider`/`Model`/`Effort`；仅 `provider` 与 `model` 均非空时返回 `ModelSelection`，否则 `undefined`；不在 `common` 与 `complex` 间回退。
- `readTaskPreset(config, taskType?)`：按 `taskType ?? readDefaultTaskType(config)` 读取对应前缀的 `Preset`（`commonTaskPreset` / `complexTaskPreset`），去除首尾空白；缺失或非字符串返回 `''`；不在 `common` 与 `complex` 间回退。

## 4. 客户端表单状态 (`src/client/task-config.tsx`)

`TaskConfigFields`：

```ts
export type TaskConfigFields = Record<
  | 'commonTaskProvider'
  | 'commonTaskModel'
  | 'commonTaskEffort'
  | 'commonTaskPreset'
  | 'complexTaskProvider'
  | 'complexTaskModel'
  | 'complexTaskEffort'
  | 'complexTaskPreset',
  string
> & {
  readonly defaultTaskType?: TaskType | undefined;
};
```

`TaskConfigState` 对应暴露上述 8 个文本字段的 `SettingsFieldState` 及 `defaultTaskType: SettingsFieldState`。

两个 `PresetDefaults` 实例分别绑定字段 `commonTaskPreset` 与 `complexTaskPreset`，排除列表均为 `TASK_PRESET_EXCLUDED_IDS = ['sa-dispatch']`。

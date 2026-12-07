# Data Model: 调度会话压缩比例

## Entities

### 调度预设

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | `sa-dispatch` |
| `name` | string | `SA-调度会话` |
| `plugins` | array | 预设子行 |

### compaction-basic 配置

| Field | Type | Target | Constraint |
| --- | --- | --- | --- |
| `thresholdRatio` | number | `0.2` | 大于 `retainRatio` |
| `retainRatio` | number | `0.05` | 小于 `thresholdRatio` |

## Relationships

- 调度预设包含 `compaction` 组。
- `compaction` 组包含 `compaction-basic` 子行。
- `compaction-basic` 的配置决定调度会话压缩触发与近期对话保留比例。

## State

无持久状态与状态迁移；配置在预设装载时解析并校验。

## Validation

- 两个比例均为数值。
- `0 < thresholdRatio <= 1`。
- `0 <= retainRatio < thresholdRatio`。
- 同一配置不得同时出现 `retainRatio` 与 `retainTokens`。
# Research: 调度会话压缩比例调整

## Findings

### 配置位置

- `cordis.patch.yml` 的 `preset-sa-dispatch` 行内，`compaction` 组的 `compaction-basic` 子行当前配置为 `thresholdRatio: 0.3`。
- 同一压缩组的 `command-compact` 与 `tool-result-pruner` 配置无需变化。
- `tests/support/standard-preset.yml` 中 `compaction-basic` 没有配置，使用宿主默认值。

### 字段语义与校验

上游 `@deepseek-ai/dsh-compaction-basic` 的类型定义与 README 确认：

- `thresholdRatio` 表示压缩触发压力占模型窗口的比例。
- `retainRatio` 表示原样保留的近期对话预算比例。
- `retainRatio` 必须小于解析后的 `thresholdRatio`，否则加载失败。
- 目标值 `0.2` 与 `0.05` 满足关系约束。

### 测试与文档表面

- `tests/presets-patch.test.ts` 精确断言调度预设的 `compaction-basic` 配置，并对照标准预设。
- `docs/how-it-works.md` 当前写明 `thresholdRatio: 0.3` 与 30% 触发比例。
- `README.md` 的“关于调度会话”是用户可见的调度预设说明入口。
- `CHANGELOG.md` 已有 `Unreleased` 段，分支变更按宪法在合并前追加条目。

## Decision

- 仅修改调度预设的两个比例，不修改标准预设。
- 使用上游字段名 `retainRatio`。
- 测试断言完整配置对象，防止只改阈值而遗漏保留比例。

## Rationale

配置结构简单，变更点可由现有结构测试直接覆盖；不引入新的运行时校验或抽象。

## Alternatives Considered

- 只在测试中新增 `retainRatio` 检查：舍弃，结构测试应一次断言完整配置对象。
- 修改标准预设作为统一基线：舍弃，需求限定调度会话，标准预设应保持宿主默认。
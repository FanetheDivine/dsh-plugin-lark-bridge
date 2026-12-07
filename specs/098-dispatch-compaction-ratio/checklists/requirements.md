# 需求质量检查清单：调度会话压缩比例调整

**Purpose**: 检查规格是否完整、明确、可测试。
**Created**: 2026-12-07
**Feature**: [spec.md](../spec.md)

## 范围与追踪

- [x] CHK001 规格明确限定为 `SA-调度会话` 的 `compaction-basic` 子行。
- [x] CHK002 每个功能需求都能追溯到用户场景或验收场景。
- [x] CHK003 标准预设被明确列为不回归基线。

## 完整性与清晰度

- [x] CHK004 两个配置字段名与目标值均已写明：`thresholdRatio: 0.2`、`retainRatio: 0.05`。
- [x] CHK005 `retain` 到 `retainRatio` 的解释已由上游配置定义确认，并记录在澄清与假设中。
- [x] CHK006 比例关系约束已说明：`retainRatio` 小于 `thresholdRatio`。
- [x] CHK007 文档同步范围与内容已写明。

## 可验证性

- [x] CHK008 验收场景包含配置读取、压缩触发与保留量。
- [x] CHK009 成功标准包含精确配置对象、测试命令与文档内容。
- [x] CHK010 测试要求精确断言两个字段，避免只检查字段存在。

## Notes

- D-001 已由上游配置定义解决，无待确认项。
- `/speckit-implement` 读取复选框状态作为门禁，不得修改标记。
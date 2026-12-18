# Requirements Checklist: 同步模板 GUI 端口占用时的系统分配回退

**Purpose**: 检查规格是否完整、可验证、内部一致，能否直接支撑计划与任务生成
**Created**: 2026-12-18
**Feature**: [spec.md](../spec.md)

**Note**: 本清单由 `/speckit-specify` 初评，`/speckit-clarify` 与复审更新。
**Review Ownership**: 本清单属于复审方。只有复审方判定条目满足时才标记 `[x]`。
**Marker Semantics**: `[x]` 表示需求质量条目已审查通过，不表示实现完成。

## 覆盖完整

- [x] CHK001 规格已声明变更类别（缺陷修复）
- [x] CHK002 端口确定顺序、占用回退与实际端口导出在用户故事与需求中完整覆盖（US1、FR-001 至 FR-004）
- [x] CHK003 失败路径、skill 文档同步与测试要求有对应需求（FR-005 至 FR-008）

## 可验证

- [x] CHK004 每条功能需求表述为可核验的脚本行为、文档要求或测试要求
- [x] CHK005 每条成功标准可通过 `tests/gui-up.test.ts` 与 `pnpm full-check` 验证

## 决策闭合

- [x] CHK006 期望端口与系统分配优先级（D-001）已确认并写入 FR-001 至 FR-003
- [x] CHK007 占用进程处置（D-002）已确认并写入 FR-003
- [x] CHK008 实际端口传递与本仓库文档定制保留边界（D-003、D-004）已确认并写入 FR-004、FR-006、FR-007
- [x] CHK009 完整规格已获得 `Approved`

## Notes

- 已核对本仓库 `.dsh/skills/real-device-test/SKILL.md` 与 `references/pitfalls.md`，确认阶段 2 热更新步骤需保留 `lark_notify` 与插件配置键说明。

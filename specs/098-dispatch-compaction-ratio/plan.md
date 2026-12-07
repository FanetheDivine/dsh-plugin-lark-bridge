# Implementation Plan: 调度会话压缩比例调整

**Branch**: `chore/098-dispatch-compaction-ratio` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/098-dispatch-compaction-ratio/spec.md`

**Status**: Approved

## Open Decisions

无待确认实现决策。

## Clarifications

### Session 2026-12-07

- [D-001] Q: 用户所称 `retain` 对应哪个配置字段？ -> A: 上游 `@deepseek-ai/dsh-compaction-basic` 使用 `retainRatio`。
- [D-002] Q: 是否继续实现并自行合并 PR？ -> A: 用户批准规格并明确要求继续实现，PR 自行合并。

## Review Record

- 2026-12-07 | Decision: Approved | Scope: current full document | Open items: none | Risks: none | Note: 用户在规格批准时明确要求继续实现。

## Summary

把 `SA-调度会话` 预设中 `compaction-basic` 的配置从 `thresholdRatio: 0.3` 调整为 `thresholdRatio: 0.2`，新增 `retainRatio: 0.05`。同步 README、机制文档、CHANGELOG 与预设结构测试。标准预设与压缩组其他子行保持不变。

## Technical Context

**Language/Version**: TypeScript 6.0.3，Node.js >= 24.9.0

**Primary Dependencies**: `@deepseek-ai/dsh-agent-preset`、`@deepseek-ai/dsh-compaction-basic`（宿主提供）、`yaml` 2.9.1

**Storage**: YAML 预设补丁，无数据库

**Testing**: Vitest 4.1.10，`pnpm test:code` 与 `pnpm test:dist`

**Target Platform**: DSH 插件，跨平台；本次配置不涉及平台分支

**Project Type**: DSH 插件与 TypeScript 库

**Performance Goals**: 配置变更无额外运行时开销；压缩在模型窗口压力达到 20% 时触发，原样保留最近 5% 的对话预算

**Constraints**: `retainRatio` 必须小于 `thresholdRatio`；标准预设保持宿主默认；不提升版本号

**Scale/Scope**: 一个预设、两个配置字段、三个文档位置、一个测试断言

## Constitution Check

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不新增或调整依赖。 |
| II. 测试同步 | PASS | 更新 `tests/presets-patch.test.ts`，运行 `pnpm check` 与 `pnpm build`。 |
| III. 文档结构 | PASS | 更新 `README.md`、`docs/how-it-works.md` 与 `CHANGELOG.md`。 |
| IV. 质量门禁 | PASS | 实现后运行 `pnpm format && pnpm check`；合并前运行 `pnpm check`。 |
| V. 公开引用 | PASS | 计划与规格只引用仓库内路径。 |

## Project Structure

### Documentation (this feature)

```text
specs/098-dispatch-compaction-ratio/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
cordis.patch.yml          # SA-调度会话 compaction-basic 配置
README.md                 # 调度会话压缩行为说明
docs/how-it-works.md      # 压缩机制说明
CHANGELOG.md              # Unreleased 变更条目
tests/presets-patch.test.ts
```

**Structure Decision**: 沿用现有单插件结构；配置位于 `cordis.patch.yml`，结构测试位于 `tests/`，文档分属 README 与 `docs/`。

## Implementation Phases

1. 修改 `cordis.patch.yml`：`thresholdRatio: 0.2`、`retainRatio: 0.05`。
2. 同步 `README.md` 与 `docs/how-it-works.md` 的触发与保留比例。
3. 更新 `tests/presets-patch.test.ts` 的精确配置断言与测试名称。
4. 在 `CHANGELOG.md` 的 `Unreleased` 增加条目。
5. 运行格式、类型、Lint、代码测试与构建测试。

## Verification

- `pnpm exec vitest run --project code tests/presets-patch.test.ts`
- `pnpm format`
- `pnpm check`
- `pnpm build`

## Complexity Tracking

无宪法偏离。
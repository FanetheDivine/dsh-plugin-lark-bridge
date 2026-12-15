# Implementation Plan: 调度会话加入后台任务工具

**Branch**: `feat/101-dispatch-session-job-tools` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/101-dispatch-session-job-tools/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-15

- [D-001] Q: 加入 `tool-jobs` 后，是否同时启用 shell 工具的 `run_in_background` 参数与后台任务完成通知？ -> A: 完整启用，采用宿主标准预设的 `tool-jobs` 行为。
- [D-002] Q: `tool-jobs` 的完成通知与等待参数是否沿用宿主默认？ -> A: 沿用宿主默认，不写配置覆盖。
- [D-003] Q: 是否修改调度提示词补充后台任务规则？ -> A: 不修改。
- [D-004] Q: 是否在真实 DSH 宿主上做端到端验证？ -> A: 做。
- (探索发现) `tests/support/standard-preset.yml` 中标准预设的子行声明为 `id: tool-jobs`、`name: '@deepseek-ai/dsh-tool-jobs'`，无配置。
- (探索发现) `tests/presets-patch.test.ts` 逐项断言 `SA-调度会话` 子行列表；`tool-jobs` 加入后需同步更新该列表并补充配置一致性断言。
- (探索发现) 归属文档 `docs/how-it-works.md` 与 `docs/known-risks.md` 当前记录 `SA-调度会话` 不含 `tool-jobs`；`README.md` 仅保留用户可见功能简介。
- (探索发现) 本插件不直接依赖 `@deepseek-ai/dsh-tool-jobs`，预设补丁按包名由宿主加载，与标准预设的其他工具包一致。

## Review Record

- 2026-12-15 | Decision: Waived | Scope: current full document | Open items: none | Risks: 后台任务完成通知按宿主默认会唤醒空闲的调度会话；实机验证依赖宿主提供 jobs 服务 | Reason: 用户指示后续自动推进

## Summary

在 `cordis.patch.yml` 的 `SA-调度会话` 预设中加入宿主 `tool-jobs` 子行，完整启用 `job_output`、`job_list`、`job_kill`、shell `run_in_background` 与后台任务完成通知。子行与宿主标准预设保持一致且不写配置覆盖，调度提示词与插件运行时代码保持不变。同步更新预设结构测试、用户文档、开发者文档与 `CHANGELOG.md`，并在真实 DSH 宿主验证工具表与后台任务流程。

## Technical Context

**Language/Version**: TypeScript 6，Node.js 24.9+，Cordis 预设补丁 YAML

**Primary Dependencies**: 宿主提供 `@deepseek-ai/dsh-tool-jobs`（与 `@deepseek-ai/*` 同版本 0.3.0-rc.1）；本插件唯一运行时依赖 `dsh-plugin-meta-tools@0.2.1` 不变

**Storage**: N/A

**Testing**: vitest（`tests/presets-patch.test.ts`）、`pnpm format`、`pnpm check`、`pnpm build`，真实 DSH 宿主端到端验证

**Target Platform**: DSH 宿主，覆盖 Windows、macOS 与 Linux

**Project Type**: DSH 插件

**Performance Goals**: 无新增性能目标

**Constraints**: 只修改预设补丁、测试、文档与变更记录；不修改调度提示词与插件运行时代码；标准预设快照保持不变

**Scale/Scope**: 1 个预设子行、1 个测试文件、4 份文档与变更记录

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不新增或升级 `@deepseek-ai/*` 依赖；`tool-jobs` 由宿主按包名加载，版本随宿主 0.3.0-rc.1 |
| II. 测试同步 | PASS | 更新 `tests/presets-patch.test.ts` 断言 `tool-jobs` 子行；不涉及打包内容变化；在真实宿主验证工具表与后台任务流程 |
| III. 文档结构 | PASS | 用户可见变化更新 `README.md`；机制与风险更新 `docs/how-it-works.md` 与 `docs/known-risks.md`；`CHANGELOG.md` 增加条目 |
| IV. 质量门禁 | PASS | 执行 `pnpm format && pnpm check && pnpm build` |
| V. 公开引用 | PASS | 仅引用仓库内路径与公开包名 |
| 治理 | PASS | 规格已获批准，无待决项，无偏离 |

复核（Phase 1 后）：设计只新增预设子行与文档测试同步，全部原则继续通过。

## Project Structure

### Documentation (this feature)

```text
specs/101-dispatch-session-job-tools/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── preset-patch.md
├── checklists/
│   └── requirements.md
└── spec.md
```

### Source Code (repository root)

```text
cordis.patch.yml
tests/
└── presets-patch.test.ts
docs/
├── how-it-works.md
└── known-risks.md
README.md
CHANGELOG.md
```

**Structure Decision**: 复用现有插件根目录与测试、文档布局，不新增源码模块。

## Complexity Tracking

无。

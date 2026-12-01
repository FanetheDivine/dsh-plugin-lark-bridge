# Implementation Plan: 普通任务与复杂任务的模型及预设配置

**Branch**: `feat/083-task-model-config` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/083-task-model-config/spec.md`

**Status**: Waived

## Open Decisions

<!--
Status values:
- Draft: the current full document is not approved or waived.
- Approved: the user approved the current full document.
- Waived: the user waived the review and accepted the recorded risks.
Record each undecided question with a stable id and its dependencies.
-->

无。全部实现决策已由规格（D-001 ~ D-006）及仓库现有约定唯一确定，见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-01

- 无额外实现歧义：配置键命名（`commonTaskPreset` / `complexTaskPreset`）、服务签名（`taskPreset(taskType?: TaskType): string`）、`session_create` 透传显式 `agent_preset`（对齐 `dsh-plugin-meta-tools@0.1.7`）、前端双 `PresetDefaults` 与分组结构均直接由规格与仓库既有模式确定。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document（用户已批准完整规格并授权计划按 Waive 推进任务拆分、实现、测试、文档同步与验证） | Open items: none | Risks: 旧字段 `taskPreset` 不迁移，升级后需重新配置普通/复杂任务预设；不新增列举预设工具，显式 `agent_preset` 需提供准确标识

## Summary

将 `lark-super-agent` 行的单一 `taskPreset` 替换为 `commonTaskPreset` 与 `complexTaskPreset`（移除旧 `taskPreset`，不迁移），使普通任务与复杂任务各自独立拥有「模型（provider/model/effort）+ 预设」两套配置。在「调度会话」配置页按「普通任务」和「复杂任务」两个分组渲染，每组标题旁提供「默认」/「设为默认」切换，组内包含独立的模型选择器与预设选择器（两个预设菜单均排除 `sa-dispatch`）。在 `sa-dispatch` 的 `session_create` 中按 `task_type`（为空时取 `defaultTaskType`）同时解析对应任务类型的模型与预设，并新增可选 `agent_preset` 显式覆盖参数（直接透传宿主校验，不回退）；同步更新工具描述、`SA_DISPATCH_PROMPT`、中英文字典、文档与单元测试。

## Technical Context

**Language/Version**: TypeScript 6，Node.js ≥ 24.9

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5、`@deepseek-ai/cordis` ~4.1.0、`@deepseek-ai/schemastery` ~3.19.0、`dsh-plugin-meta-tools` 0.1.7、React 18

**Storage**: 宿主 `lark-super-agent` 行配置（volatile 字符串与联合字面量字段）

**Testing**: vitest（`pnpm check` 运行 typecheck + biome + `test:code`；`pnpm build` 运行 tsdown + dts + `test:dist`）

**Target Platform**: DSH 宿主进程（Node.js）与 Web GUI（浏览器）

**Project Type**: DSH 插件

**Performance Goals**: 配置修改经 volatile 字段热重载实时生效，无重启开销

**Constraints**: 不变更宿主依赖版本；中英文字典键集完全一致；显式参数失败即报错、配置项不可用回退宿主默认且不在两种任务间回退

**Scale/Scope**: 插件内约 11 个源文件、8 个测试文件及 3 份文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | Phase 0 前 | Phase 1 后 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 通过 | 不新增、升级或改动任何 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 通过 | 通过 | 同步更新并扩充配置读取、服务、`session_create`、提示词、预设/模型目录与 `TaskConfigPage` 单元测试，并执行 `pnpm build` 回归打包与产物测试 |
| III. 文档结构 | 通过 | 通过 | 同步更新 `docs/how-it-works.md`、`docs/known-risks.md`、`docs/development.md` 与 `cordis.patch.yml` 注释；按分支规则在 push/merge 时维护 `CHANGELOG.md`；保持每文件顶部与函数/常量注释完整 |
| IV. 质量门禁 | 通过 | 通过 | 变更后执行 `pnpm format && pnpm check` 及 `pnpm build` |
| V. 公开引用 | 通过 | 通过 | 全部跟踪文件仅使用仓库内相对路径或公网 URL |

## Project Structure

### Documentation (this feature)

```text
specs/083-task-model-config/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── session-create.md
└── tasks.md              # 由 /speckit-tasks 生成
```

### Source Code (repository root)

```text
cordis.patch.yml                      # 更新 session_create 注释说明
docs/
├── how-it-works.md                   # 更新「任务会话模型」与「调度服务与预设叠加」说明
├── known-risks.md                    # 更新「任务会话模型与预设」关于 agent_preset 的说明
└── development.md                    # 同步文件地图与测试清单说明
src/
├── lark-super-agent/
│   ├── api.ts                        # taskPreset 签名改为 (taskType?: TaskType) => string
│   ├── config.ts                     # 移除 taskPreset，新增 commonTaskPreset / complexTaskPreset
│   ├── task-model.ts                 # readTaskPreset 支持可选 taskType，按默认任务类型解析
│   ├── service.ts                    # SuperAgentService.taskPreset 透传 taskType
│   └── index.ts                      # 接线 readTaskPreset(config, taskType)
├── sa-dispatch/
│   ├── session-create.ts             # 新增 agent_preset 显式覆盖参数，按 task_type 读取预设，更新描述
│   └── prompt.ts                     # 更新 Start a task：未明确要求时省略 agent_preset
└── client/
    ├── locales.ts                    # 更新 taskConfig.* 中英文分组、模型与预设文案
    ├── task-model-field.tsx          # 演进为任务分组组件（标题+默认切换+模型+预设），导出字段常量
    ├── task-config.tsx               # 表单绑定 commonTaskPreset / complexTaskPreset，渲染双分组
    └── index.ts                      # 拆分 commonTaskPresets / complexTaskPresets 两个 PresetDefaults 实例
tests/
├── task-model.test.ts                # 覆盖 common/complex/default 任务预设读取与不回退
├── lark-super-agent-index.test.ts    # 覆盖 service.taskPreset(taskType) 与旧 taskPreset 忽略
├── session-create.test.ts            # 覆盖 agent_preset 显式覆盖、task_type 预设解析与组合场景
├── sa-dispatch.test.ts               # 覆盖提示词 Start a task 更新
├── preset-defaults.test.ts           # 覆盖 commonTaskPreset / complexTaskPreset 读写与排除 sa-dispatch
├── model-defaults.test.ts            # 适配 TaskConfigForm 字段更新
├── client.test.ts                    # 覆盖 TaskConfigPage 分组渲染、默认切换、模型与预设展示及字典键同步
└── list-models.test.ts / tool-schema.test.ts # 确认 service mock 兼容新签名
```

**Structure Decision**: 沿用仓库单包 DSH 插件布局与既有模块边界，不新增顶层目录或新入口。将 `src/client/task-model-field.tsx` 扩展为单个任务类型分组渲染（或保持文件原名以减少无关重命名，同时导出 `COMMON_TASK_PRESET_FIELD` / `COMPLEX_TASK_PRESET_FIELD` 与 `TaskTypeGroup`），保持扩散面最小。

## Complexity Tracking

无宪章偏离。

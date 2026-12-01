# Implementation Plan: 采用 meta-tools 0.1.8 的模型与预设工具

**Branch**: `feat/084-meta-tools-upgrade` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/084-meta-tools-upgrade/spec.md`

**Status**: Waived

## Open Decisions

无。实现选择由规格（D-001 ~ D-006）与仓库既有约定唯一确定，见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-01

- 无额外实现歧义：依赖升级方式、补丁开关写法、删除范围、测试替换方式、文档归属与实机验证流程均直接由规格与仓库既有模式确定。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document（用户已批准完整规格，并授权一次走完 plan → tasks → 实现 → 测试与文档同步，不再逐项确认） | Open items: none | Risks: 上游 0.1.8 的三个工具行为随 meta-tools 发布变化，本仓只保留工具名与调度侧约束；实机验证用例为一次性脚本

## Summary

把随包安装的 `dsh-plugin-meta-tools` 从 0.1.7 升到 0.1.8。0.1.8 新增 `list_models`、`session_model`、`list_presets` 三个工具，与本插件 `sa-dispatch` 子行自带的 `list_models`、`session_model` 同名。删除本插件的两份实现，只保留覆写的 `session_create`；`SA-调度会话` 的 `meta-tools` 子行显式开启十四个开关（`session_create` 保持 `false`）。提示词补一句预设名到 id 的取值指引，文档收敛到「工具名 + 调度侧约束」，测试与 `CHANGELOG.md` 同步。

## Technical Context

**Language/Version**: TypeScript 6，Node.js ≥ 24.9

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5、`@deepseek-ai/cordis` ~4.1.0、`dsh-plugin-meta-tools` 0.1.8、React 18

**Storage**: N/A（配置在 `cordis.patch.yml` 与行配置中）

**Testing**: vitest（`pnpm check` 运行 typecheck + biome + `test:code`；`pnpm build` 运行 tsdown + dts + `test:dist`）

**Target Platform**: DSH 宿主进程（Node.js）与 Web GUI（浏览器）

**Project Type**: DSH 插件

**Performance Goals**: 工具数量与升级前一致，注册与热重载路径不变

**Constraints**: 不变更宿主 `@deepseek-ai/*` 依赖版本；同一作用域内工具名唯一；删除的实现不得留下导入与测试

**Scale/Scope**: 2 个源文件删除、1 个源文件接线调整、1 段提示词、2 个测试文件删除、3 个测试文件更新、3 份文档与 1 份补丁

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | Phase 0 前 | Phase 1 后 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 通过 | 不改 `@deepseek-ai/*` 版本；只升级 `dsh-plugin-meta-tools` 并以同版本列入 `minimumReleaseAgeExclude` |
| II. 测试同步 | 通过 | 通过 | 删除两个被上游接管的测试，更新注册、提示词、补丁与打包断言；实机验证在真实宿主完成 |
| III. 文档结构 | 通过 | 通过 | `how-it-works.md` 与 `known-risks.md` 只保留工具名与调度侧约束，细节由 meta-tools 承担；`CHANGELOG.md` 按分支规则增加 `Unreleased` 条目；文件顶部与函数注释齐全 |
| IV. 质量门禁 | 通过 | 通过 | 变更后执行 `pnpm format && pnpm check` 与 `pnpm build` |
| V. 公开引用 | 通过 | 通过 | 只引用仓库内路径与公网 URL |

## Project Structure

### Documentation (this feature)

```text
specs/084-meta-tools-upgrade/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── preset-patch.md
├── real-device-report.md # 实机验证结论
└── tasks.md              # 由 /speckit-tasks 生成
```

### Source Code (repository root)

```text
package.json                          # dependencies 升级到 0.1.8
pnpm-workspace.yaml                   # minimumReleaseAgeExclude 条目改名
pnpm-lock.yaml                        # pnpm install 更新
cordis.patch.yml                      # meta-tools 行写出十四个开关
src/sa-dispatch/
├── index.ts                          # 移除 list_models 与 session_model 的注册与导入
├── list-models.ts                    # 删除
├── session-model.ts                  # 删除
└── prompt.ts                         # 「Start a task」段增加 list_presets 指引
tests/
├── list-models.test.ts               # 删除
├── session-model.test.ts             # 删除
├── sa-dispatch.test.ts               # 注册集合与提示词断言
├── presets-patch.test.ts             # 十四键断言
└── package-pack.test.ts              # 依赖版本断言
docs/
├── how-it-works.md                   # 预设组成与子行说明收敛到工具名
└── known-risks.md                    # 覆写对照版本、移除预设列举限制
CHANGELOG.md                          # Unreleased 条目
```

**Structure Decision**: 沿用仓库单包 DSH 插件布局与既有模块边界，不新增目录、入口或依赖。

## Complexity Tracking

无宪章偏离。
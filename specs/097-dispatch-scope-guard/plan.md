# Implementation Plan: 防止调度会话扩大化用户任务

**Branch**: `fix/097-dispatch-scope-guard` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/097-dispatch-scope-guard/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-07

- 全部技术落点、测试兼容策略、脱敏英文正反例形式与文档同步范围均已通过仓库探索确认，无未决实现问题；用户已在确认 D-002 ~ D-005 时明确授权按推荐方案实现、创建 PR 并合并。

## Review Record

- 2026-12-07 | Decision: Waived | Scope: current full document | Open items: none | Risks: 提示词防扩大化依赖调度会话模型遵守，插件不做运行期自然语言审查 | Reason: 用户明确指示「按推荐方案实现，PR 由你自行合并」，授权跳过计划人工审查直接实施并交付

## Summary

收紧 `SA_DISPATCH_PROMPT`（`src/sa-dispatch/prompt.ts`）的 `## Start a task` 与 `## Add messages to a task` 两个小节：明确写入任务会话的文本（`session_create` 的 `prompt`、`session_send` 的 `text`、`task_update` 的 `add_message`）只能包含用户原话与任务运行必需的事实（路径、环境、链接）；缺失子范围时按用户原话直接派发而不自行猜测补全；将原有宽泛的清晰化重写许可收紧为默认原样保留、仅做最小化清晰整理；补充覆盖动作升级、范围外扩、擅自加验收清单与过度扩写结构四类形态的脱敏通用英文正反例。同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，通过 `pnpm format && pnpm full-check` 验证。

## Technical Context

**Language/Version**: TypeScript 6.x / Node.js >= 24.9（ESM）

**Primary Dependencies**: `@deepseek-ai/dsh-*` `0.2.2-rc.5`、`dsh-plugin-meta-tools` `0.2.0`（本次不变更依赖）

**Storage**: N/A（无数据存储变更）

**Testing**: Vitest（`pnpm test:code`、`pnpm test:dist`），重点文件 `tests/sa-dispatch.test.ts`

**Target Platform**: DSH 宿主插件（Node.js 服务端 + tsdown 打包产物）

**Project Type**: DSH 插件单仓项目

**Performance Goals**: N/A（纯提示词文案更新，不增加运行时开销）

**Constraints**: 保持 `SA_DISPATCH_PROMPT` 既有 15 个 `##` 小节顺序、英文祈使句风格与不相关条款不变；不改动运行期代码逻辑；不泄露内部项目名

**Scale/Scope**: 1 个源码文件、1 个测试文件、3 个文档/变更日志文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS — 本次不修改任何依赖与 `package.json` / `pnpm-workspace.yaml`。
- **II. 测试同步（不可协商）**: PASS — 同步更新 `tests/sa-dispatch.test.ts` 覆盖新增与修订的防扩大化规则和四类正反例，并运行 `pnpm full-check`（含 `test:code` 与 `test:dist` 打包回归）。不涉及宿主装载或运行时链路逻辑改动，无需实机测试。
- **III. 文档结构**: PASS — 按归属文档同步更新 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，不复述规则，`README.md` 不涉及用户使用入口变化无需修改；`src/sa-dispatch/prompt.ts` 保持文件顶部注释清晰。
- **IV. 质量门禁**: PASS — 变更完成后执行 `pnpm format && pnpm full-check`（涵盖 `pnpm check` 与 `pnpm build`），确保零错误通过。
- **V. 公开引用**: PASS — 四类正反例全部使用脱敏通用英文案例，不写入本机路径、内部项目名或私有 URL。

设计阶段后复核：五条原则全部 PASS，无偏离。

## Project Structure

### Documentation (this feature)

```text
specs/097-dispatch-scope-guard/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
└── sa-dispatch/
    └── prompt.ts        # SA_DISPATCH_PROMPT 提示词正文更新

tests/
└── sa-dispatch.test.ts  # 提示词规则与四类正反例断言更新

docs/
├── how-it-works.md      # 调度会话写入任务文本约束同步
└── known-risks.md       # 提示词范围约束边界风险同步

CHANGELOG.md             # Unreleased 条目补充
```

**Structure Decision**: 复用现有单仓结构，仅触及 `sa-dispatch` 提示词、对应单元测试与归属文档，不新增文件或目录。

## Complexity Tracking

无宪章偏离。

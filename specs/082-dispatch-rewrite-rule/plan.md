# Implementation Plan: 调度会话转发用户消息的重写边界

**Branch**: `feat/082-dispatch-rewrite-rule` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/082-dispatch-rewrite-rule/spec.md`

**Status**: Waived

## Open Decisions

无。用户已授权按推荐方案免确认直接推进。

## Clarifications

### Session 2026-12-01

- [P-001] Q: 新增提示词条目的英文措辞与插入位置？ -> A: 在 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节末尾新增：`- You may rewrite a user message for clarity when forwarding it, but never add anything the user did not describe and never widen the scope of the user's question or request.`
- [P-002] Q: 测试如何组织？ -> A: 在 `tests/sa-dispatch.test.ts` 中新增用例断言 `section('Add messages to a task')` 包含重写边界的三个关键短语，保留全部既有测试。
- [P-003] Q: 文档与变更记录如何同步？ -> A: 更新 `docs/how-it-works.md` 的调度会话转发消息说明、`docs/known-risks.md` 的提示词遵循说明，以及 `CHANGELOG.md` 的 `Unreleased` 条目；重新运行构建以保持 `dist/` 新鲜度。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 转发重写边界依赖调度模型遵守提示词，插件不做运行期文本比对 | Reason: 用户明确指示按推荐方案免确认一路完成计划、任务拆分、实现、测试与文档同步

## Summary

在 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节补充转发用户消息的重写边界规则：允许调度会话为清晰表达而适当重写用户消息，禁止添加用户未描述的内容，禁止扩充用户提问或请求的范围。同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 及构建产物。

## Technical Context

**Language/Version**: TypeScript，tsdown 构建

**Primary Dependencies**: 无新增依赖；修改纯字符串常量 `SA_DISPATCH_PROMPT`

**Storage**: N/A

**Testing**: vitest（`pnpm test:code`、`pnpm test:dist`），biome（`pnpm check`）

**Target Platform**: DSH 宿主内的 Cordis 插件

**Project Type**: DSH 插件

**Performance Goals**: N/A

**Constraints**: 保持 `SA_DISPATCH_PROMPT` 的 15 个小节标题顺序与既有测试断言不变；保持 `dist/` 构建产物与源码同步

**Scale/Scope**: 1 个源码文件、1 个测试文件、3 个文档文件及构建产物

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不涉及任何依赖变更 |
| II. 测试同步 | 通过 | 在 `tests/sa-dispatch.test.ts` 同步新增提示词断言；通过 `pnpm check` 验证源码与打包产物测试 |
| III. 文档结构 | 通过 | 机制归属 `docs/how-it-works.md`，风险归属 `docs/known-risks.md`，分支变更记录写入 `CHANGELOG.md`；互不复述 |
| IV. 质量门禁 | 通过 | 实施后运行 `pnpm build && pnpm format && pnpm check` |
| V. 公开引用 | 通过 | 全部跟踪文件仅使用仓库内相对路径 |

## Project Structure

### Documentation (this feature)

```text
specs/082-dispatch-rewrite-rule/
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
src/sa-dispatch/prompt.ts      # SA_DISPATCH_PROMPT 提示词常量
tests/sa-dispatch.test.ts      # 调度会话提示词单元测试
docs/how-it-works.md           # 调度提示词机制文档
docs/known-risks.md            # 提示词遵循风险说明
CHANGELOG.md                   # Unreleased 变更记录
```

**Structure Decision**: 仅修改现有提示词文件、对应测试文件与文档，不新增模块，无外部契约变更（省略 `contracts/`）。

## Complexity Tracking

无宪章偏离。

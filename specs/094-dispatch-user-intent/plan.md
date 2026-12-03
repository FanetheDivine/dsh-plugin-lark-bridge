# Implementation Plan: 调度会话识别用户意图与带前置条件的延迟指令

**Branch**: `fix/094-dispatch-user-intent` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/094-dispatch-user-intent/spec.md`

**Status**: Waived

## Open Decisions

无。用户已回复「自行推进」，按推荐方案直接落地。

## Clarifications

### Session 2026-12-03

- [P-001] Q: `SA_DISPATCH_PROMPT` 的具体修订落点与措辞？ -> A: 保持 15 个小节标题顺序与平铺 `- ` 英文祈使句风格，仅修订三处：
  1. `## Add messages to a task`：改写首条意图判定句区分立即指令、带前置条件的延迟指令与给调度会话的备注；次条明确针对立即指令；新增一条专门规范延迟指令（禁提前 `session_send`、用 `task_update add_message` 记录条件 X 与待发正文 Y 并标记 `pending until X`、回复用户、处理混合消息与用户取消/修改）。
  2. `## Handle reports`：新增两条规则，要求每次上报读取 `message-task-status.json` 时核对未发出的 pending 延迟指令；明确 X 达成时仅发送 Y、记录已发送以防重复、并通知用户；明确中间进度/不明时保持等待；明确 X 失败、阻塞、需确认或未达成即停止时不发 Y，通知用户结果与 Y 未发并询问是否发送或取消。
  3. `## Other messages from the service`：在 `task_session_failure` 条目末尾追加核对 `message-task-status.json` 中 pending 延迟指令的要求（失败时不发、告知未发并询问发送或取消）。
- [P-002] Q: 测试如何组织？ -> A: 在 `tests/sa-dispatch.test.ts` 保留全部既有断言，新增用例验证 `## Add messages to a task`、`## Handle reports` 与 `## Other messages from the service` 对意图区分、延迟指令记录与防漏发/触发判定的关键表述。
- [P-003] Q: 文档与变更记录如何同步？ -> A: 更新 `docs/how-it-works.md` 调度消息转发与上报说明、`docs/known-risks.md` 任务归类与转发风险、`CHANGELOG.md` 的 `## Unreleased` 条目；运行 `pnpm build` 与 `pnpm format && pnpm check`。

## Review Record

- 2026-12-03 | Decision: Waived | Scope: current full document | Open items: none | Risks: 意图识别与延迟指令触发依赖调度会话模型遵守提示词，插件不做运行期自然语言校验 | Reason: 用户回复「自行推进」，授权按推荐方案完成计划、任务拆分、实现与验证

## Summary

修正 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`，使调度会话在处理归属未结束任务的消息时先精确识别用户意图，不再把带时间或条件前置的指令（「等 X 完成 / 验证通过 / 结束后，再做 Y」）提前用 `session_send` 发给任务会话，而是通过 `task_update add_message` 持久化记录条件与待发正文，并在收到任务上报或轮次失败通知时核对 `message-task-status.json` 决定触发、继续等待或向用户确认。同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 并运行构建与质量检查。

## Technical Context

**Language/Version**: TypeScript，tsdown 构建

**Primary Dependencies**: 无新增依赖；仅修改纯字符串常量 `SA_DISPATCH_PROMPT`

**Storage**: N/A（复用现有 `message-task-status.json` 的 `messages` 数组，不改 schema）

**Testing**: vitest（`pnpm test:code`、`pnpm test:dist`），biome（`pnpm check`）

**Target Platform**: DSH 宿主内的 Cordis 插件

**Project Type**: DSH 插件

**Performance Goals**: N/A

**Constraints**: 保持 `SA_DISPATCH_PROMPT` 的 15 个小节标题顺序、不相关条款与既有测试断言不变；不修改任何运行期代码逻辑；`dist/` 不进 git，构建只为本地 `test:dist` 新鲜度

**Scale/Scope**: 1 个源码提示词文件、1 个单元测试文件、3 个文档文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 无依赖变更 |
| II. 测试同步 | 通过 | 在 `tests/sa-dispatch.test.ts` 同步新增断言；运行 `pnpm check` 与 `pnpm build`（含 `test:dist`） |
| III. 文档结构 | 通过 | 机制归属 `docs/how-it-works.md`，风险归属 `docs/known-risks.md`，分支变更写入 `CHANGELOG.md`，不相互复述 |
| IV. 质量门禁 | 通过 | 变更后运行 `pnpm format && pnpm check` |
| V. 公开引用 | 通过 | 全部跟踪文件仅使用仓库内相对路径 |

## Project Structure

### Documentation (this feature)

```text
specs/094-dispatch-user-intent/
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
docs/how-it-works.md           # 调度服务机制说明
docs/known-risks.md            # 任务归类与转发风险说明
CHANGELOG.md                   # Unreleased 变更记录
```

**Structure Decision**: 仅修改现有提示词文件、对应测试文件与归属文档，不新增模块，无外部接口契约变更（省略 `contracts/`）。

## Complexity Tracking

无宪章偏离。

# Implementation Plan: 转发消息与评论同批注入

**Branch**: `feat/093-forward-comment-batch` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/093-forward-comment-batch/spec.md`

**Status**: Waived

## Open Decisions

无。实现选择见「技术决策」，均由规格、代码现状或宿主约束决定，依据见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-03

- 规格已确认 5 项决策（D-001 至 D-005），无遗留待定项。
- 用户确认全部推荐决策后指示「自行实现」，本次跳过实现细节逐项确认。

## Review Record

- 2026-12-03 | Decision: Waived | Scope: current full document | Open items: none | Risks: 1 秒窗口对所有消息生效；注入固定延后最多 1 秒；连发的无关消息会合并；取代 spec 032 的立即注入原则；真机验证需用户在飞书操作 | Reason: 用户指示「自行实现」

## Summary

把事件桥的注入节奏改为按静默窗口合批：

- 通过过滤的消息入队，每次入队把 1 秒静默计时重置。
- 窗口结束后一次取走队列全部消息，按 `create_time` 升序拼成一个用户消息；每条一个 `<lark-message>` 块，块之间一个换行。
- 评论的 `<quote>` 指向同批另一条消息时省略引用块，保留正文；引用目标不在本批时照常输出。
- 注入期间到达的消息进入下一批。去重、过期过滤、发送者过滤、鉴权与工作区门禁、失败丢弃、停止清理的既有规则不变。
- 同步 `docs/how-it-works.md`、`CHANGELOG.md` 与 `tests/bridge.test.ts`，重建 `dist/`。

## Technical Context

**Language/Version**: TypeScript 6，Node.js ≥ 24.9，ESM

**Primary Dependencies**: `@deepseek-ai/dsh-agent`、`@deepseek-ai/dsh-session`、`@deepseek-ai/dsh-llm`（宿主注入，保持 external）；本机 `lark-cli` 1.0.98

**Storage**: DSH home 下的 `lark-bridge/state.json`，保存 `sessionId`、`workspaceRoot`、`title`、`seen` 与 `updatedAt`

**Testing**: vitest 4，`test:code` 与 `test:dist` 两个 project；质量门禁 `pnpm format && pnpm check`

**Target Platform**: DSH 宿主（Windows、macOS、Linux），事件消费者为子进程

**Project Type**: DSH 插件（单包，`src/` + `tests/`）

**Performance Goals**: 单批注入在最后一条消息到达后 1 秒发起；事件读取与 ACK 不因注入阻塞

**Constraints**: 事件消费者只允许一个实例；ACK 由 lark-cli 完成；窗口固定 1 秒，不开放配置

**Scale/Scope**: 单用户私聊桥接，队列长度为个位数，批次通常 1–3 条

## 技术决策

- PD-001 窗口常量：`src/constants.ts` 新增 `MESSAGE_WINDOW_MS = 1_000`，不进入配置。
- PD-002 队列条目：保存 `id`、`createdAt`、`receivedAt`、`event` 与 `quote`。块在批次组装时渲染，因为引用省略要看同批的 `message_id` 集合。
- PD-003 窗口计时：每个窗口共享一个 promise 与一个 `setTimeout` 句柄。消息到达时 `clearTimeout` 后重建计时；有引用读取未完成时只清计时、不重建，读取完成入队后再重建。计时到点先清句柄再 resolve，让同窗口内的 `handleEvent` 一起等到批次完成。时长取 `BridgeDeps.messageWindowMs`，生产用 `MESSAGE_WINDOW_MS`，测试传短窗口。
- PD-004 批次组装：到点后 `splice` 取走整个队列，按 `createdAt` 升序，逐条渲染块，用 `\n` 连接，作为一次 `SessionManager.inject` 调用。
- PD-005 引用省略：`formatLarkMessage` 新增可选参数 `{ omitQuote }`；两参调用保持现有输出。省略时只去掉 `<quote>` 块，保留 `reply_to` 属性与正文。
- PD-006 串行与下一批：保留 `delivery` 链与 `draining` 标记。注入期间到达的消息重新开启窗口，前一批结束后再注入。
- PD-007 失败：整批丢弃，记录条数与 `id@创建/到达`，不重试，后续批次继续。
- PD-008 停止：清空计时器、resolve 窗口 promise、清空队列并记录丢弃条数，避免 `handleEvent` 挂起。
- PD-009 测试：`tests/bridge.test.ts` 用 50 ms 窗口配合真实计时器，覆盖窗口合并、重置、跨批顺序、引用省略、去重、过滤、失败丢弃与停止清理。
- PD-010 文档：`docs/how-it-works.md` 的「消息」小节改写注入节奏；`CHANGELOG.md` 增 `Unreleased` 条目；`README.md` 不改，因为未描述注入节奏。
- PD-011 产物：实施后运行 `pnpm build` 同步 `dist/`。

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | Phase 0 前 | Phase 1 后 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 通过 | 不改任何依赖 |
| II. 测试同步 | 通过 | 通过 | `tests/bridge.test.ts` 覆盖合批与边界；真机验证列入 quickstart |
| III. 文档结构 | 通过 | 通过 | 机制写 `docs/how-it-works.md`，变更写 `CHANGELOG.md`，`README.md` 未描述注入节奏故不改 |
| IV. 质量门禁 | 通过 | 通过 | 实施后运行 `pnpm format && pnpm check` 与 `pnpm build` |
| V. 公开引用 | 通过 | 通过 | 只引用仓库内相对路径与公网 URL |

## Project Structure

### Documentation (this feature)

```text
specs/093-forward-comment-batch/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── spec.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── bridge.ts       # 队列、静默窗口、批次组装与注入
├── constants.ts    # MESSAGE_WINDOW_MS
└── quote.ts        # 引用模型（不改）

tests/
└── bridge.test.ts  # 合批、顺序、引用省略、过滤、失败、停止清理
```

**Structure Decision**: 沿用单包结构；改动集中在 `src/bridge.ts`、`src/constants.ts` 与 `tests/bridge.test.ts`。

## Complexity Tracking

| 决策 | 原因 | 说明 |
| --- | --- | --- |
| 取代 spec 032 的「立即注入」原则 | 用户要求转发消息与评论同批注入 | 032 的 FR-004 由本 spec 的 FR-001 取代，`docs/how-it-works.md` 同步改写 |
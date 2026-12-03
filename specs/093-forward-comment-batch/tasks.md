---

description: "任务列表：转发消息与评论同批注入"
---

# Tasks: 转发消息与评论同批注入

**Input**: Design documents from `specs/093-forward-comment-batch/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、quickstart.md

**Tests**: 规格 FR-009 要求同步测试，每个用户故事都含测试任务。

**Organization**: 阶段与 commit 一一对应。

## Phase 1: 设计与门禁

**Goal**: 提交规格、计划与设计文档。

- [X] T001 提交 `specs/093-forward-comment-batch/` 的 spec、plan、research、data-model、quickstart 与检查清单

---

## Phase 2: 静默窗口合批与引用省略

**Goal**: 事件按 1 秒静默窗口合成一次注入；同批的引用块省略；转发消息与评论一次送达。

**Independent Test**: 短窗口下先后入队转发消息与评论，`inject` 调用一次，文本含两个块、转发在前、评论没有 `<quote>`。

- [X] T002 [P] 在 `src/constants.ts` 新增 `MESSAGE_WINDOW_MS = 1_000`
- [X] T003 [US1] 改写 `src/bridge.ts`：`QueuedMessage` 保存 `event` 与 `quote`；共享窗口 promise 与计时器；入队重置计时；到点取走整批、按 `createdAt` 升序渲染并用换行连接为一次 `sessions.inject`；`stop()` 清计时、resolve 窗口并清空队列
- [X] T004 [US1] 在 `tests/bridge.test.ts` 覆盖窗口合并、窗口重置、批次内按创建时间升序与注入期间到达进入下一批
- [X] T005 [US2] 为 `formatLarkMessage` 增加 `{ omitQuote }` 可选参数，批次组装时按同批 `message_id` 集合省略指向本批的引用块
- [X] T006 [US2] 在 `tests/bridge.test.ts` 覆盖同批省略与跨批保留两种输出
- [X] T007 [US3] 在 `tests/bridge.test.ts` 覆盖整批失败只记录一次并继续、停止时清空待注入队列、重复消息与过期消息不进入批次
- [X] T008 [US1] 改写 `docs/how-it-works.md` 的「消息」小节，并同步 `docs/known-risks.md` 与 `docs/dispatch-signals.md` 的注入节奏说明

**Checkpoint**: 合批、引用省略与边界行为在测试与文档中一致。

---

## Phase 3: 产物与变更记录

**Goal**: 产物、变更记录与门禁。

- [X] T009 [P] 在 `CHANGELOG.md` 的 `Unreleased` 下新增条目：飞书转发消息与评论合并为一次注入
- [X] T010 运行 `pnpm format && pnpm check` 与 `pnpm build`，同步 `dist/`
- [X] T011 按 `quickstart.md` 核对单元场景，记录真机验证待办

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3 顺序执行，阶段即 commit。
- T002 与 T001 无依赖，其余任务依赖 T003。
- T004、T006、T007 都改 `tests/bridge.test.ts`，不可并行执行。

## Implementation Strategy

1. Phase 2 完成全部用户故事：转发+评论一次注入、引用省略与边界行为。
2. Phase 3 收尾产物、变更记录与门禁。

---

## Phase 4: 引用读取期间的窗口修正

**Goal**: 引用读取慢于窗口时，同批消息不被提前注入。

- [X] T012 [US1] 在 `src/bridge.ts` 的 `touchWindow` 中加入引用读取计数：读取未完成时只清计时、不重建；读取完成入队后再重建；在 `tests/bridge.test.ts` 覆盖慢读取仍合批
- [X] T013 [US1] 同步 `spec.md` 的 FR-002、`docs/how-it-works.md`、`plan.md`、`research.md` 与 `CHANGELOG.md`

**Checkpoint**: 真实 `messages-mget` 延迟（约 1.4 秒）下转发与评论仍合成一次注入。

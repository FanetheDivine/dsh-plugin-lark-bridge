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

- [ ] T001 提交 `specs/093-forward-comment-batch/` 的 spec、plan、research、data-model、quickstart 与检查清单

---

## Phase 2: Foundational - 窗口与批次机制

**Goal**: 队列保存事件与引用，入队重置 1 秒窗口，到点整批注入。

**⚠️ 阻塞**: 三个用户故事都依赖本阶段。

- [ ] T002 [P] 在 `src/constants.ts` 新增 `MESSAGE_WINDOW_MS = 1_000`
- [ ] T003 改写 `src/bridge.ts`：`QueuedMessage` 保存 `event` 与 `quote`；共享窗口 promise 与计时器；入队重置计时；到点取走整批、按 `createdAt` 升序渲染并用 `\n` 连接为一次 `sessions.inject`；`stop()` 清计时、resolve 窗口并清空队列

**Checkpoint**: 单条与多条消息都按窗口注入。

---

## Phase 3: User Story 1 - 转发消息与评论一次注入 (Priority: P1) 🎯 MVP

**Goal**: 转发消息与指向它的评论进入同一批。

**Independent Test**: 假计时器下先后入队两条，推进 1 秒后 `inject` 调用一次，文本含两个块且转发在前。

- [ ] T004 [P] [US1] 在 `tests/bridge.test.ts` 覆盖窗口合并、窗口重置、批次内按创建时间升序与注入期间到达进入下一批
- [ ] T005 [US1] 改写 `docs/how-it-works.md` 的「消息」小节：窗口、批次组成、块间换行与既有过滤规则

**Checkpoint**: 合批行为在测试与文档中一致。

---

## Phase 4: User Story 2 - 同批评论省略被引内容 (Priority: P2)

**Goal**: 引用目标在本批时省略 `<quote>`，保留 `reply_to` 属性与正文。

- [ ] T006 [P] [US2] 在 `src/bridge.ts` 为 `formatLarkMessage` 增加 `{ omitQuote }` 可选参数，省略时只去掉 `<quote>` 块
- [ ] T007 [US2] 批次组装时把同批 `message_id` 集合传给渲染，省略指向本批的引用块
- [ ] T008 [US2] 在 `tests/bridge.test.ts` 覆盖同批省略与跨批保留两种输出

**Checkpoint**: 转发卡片与聊天记录不再在引用里重复。

---

## Phase 5: User Story 3 - 边界与清理

**Goal**: 失败丢弃、停止清空、去重与过滤在合批下保持原语义。

- [ ] T009 [US3] 在 `tests/bridge.test.ts` 覆盖整批失败只记录一次并继续、停止时清空待注入队列、重复消息与过期消息不进入批次

**Checkpoint**: 边界行为与 spec 的边缘场景一致。

---

## Phase 6: Polish

**Goal**: 产物、变更记录与门禁。

- [ ] T010 [P] 在 `CHANGELOG.md` 的 `Unreleased` 下新增条目：飞书转发消息与评论合并为一次注入
- [ ] T011 运行 `pnpm format && pnpm check` 与 `pnpm build`，同步 `dist/`
- [ ] T012 按 `quickstart.md` 核对单元场景，记录真机验证待办

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 顺序执行，阶段即 commit。
- T002 与 T001 无依赖，其余任务依赖 Phase 2 的 T003。
- T004、T006、T008、T009 都改 `tests/bridge.test.ts`，不可并行执行。

## Implementation Strategy

1. Phase 2 与 Phase 3 完成 MVP：转发+评论一次注入。
2. Phase 4 处理重复引用。
3. Phase 5 补齐边界，Phase 6 收尾。
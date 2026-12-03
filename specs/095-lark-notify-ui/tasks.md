---

description: "Task list for lark_notify notification card UI redesign"
---

# Tasks: lark_notify 通知卡片 UI 改造

**Input**: Design documents from `specs/095-lark-notify-ui/`

**Prerequisites**: `plan.md` (Approved), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/tasks-route.md`

**Tests**: 按项目宪章 II（测试同步，不可协商），每个功能阶段同步补充或更新对应 `tests/` 单元测试并运行 `pnpm format && pnpm check`。

**Organization**: 按项目开发流程，每个 Phase 对应一个 commit。阶段内标记 `[P]` 的任务可并行。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应用户故事（`[US1]`、`[US2]`、`[US3]`）

---

## Phase 1: Foundational（后端元数据持久化与活跃任务查询通道）

**Purpose**: 持久化 `taskTitle` 到 `lark_notify` 结果元数据，并暴露同源只读路由 `GET /lark-bridge/tasks` 供前端实时查询活跃任务。

- [X] T001 [P] 在 `src/notify-tasks.ts` 新增 `ActiveTasksSnapshot` 类型与 `readActiveTasks(home?: string)`：调度工作区已配置且台账校验通过时返回 `{ available: true, tasks }`（仅含 `id`、`title`、`sessionId`），工作区未配置或台账校验失败时返回 `{ available: false, tasks: [] }`
- [X] T002 [P] 在 `src/tools.ts` 扩展 `NotifyResult`、`output.schema` 与 `output.presentationMeta`：带 `task_id` 且解析成功时返回并持久化非空 `taskTitle` 与 `taskSessionId`
- [X] T003 在 `src/routes.ts` 新增同源只读路由 `GET /lark-bridge/tasks`（沿用回环、`Origin` 与 `connection.requestRejection` 校验，仅返回 `{ available, tasks }`），并在 `src/index.ts` 将 `readActiveTasks` 注入 `registerRoutes`
- [X] T004 [P] 在 `tests/notify-tasks.test.ts` 补充 `readActiveTasks` 单元测试（正常活跃列表、未配置工作区、台账校验失败）
- [X] T005 [P] 在 `tests/tools.test.ts` 更新并补充带 `task_id` 成功返回 `taskTitle` 与 `presentationMeta` 携带 `taskTitle` / `taskSessionId` 的单元测试
- [X] T006 [P] 在 `tests/routes.test.ts` 更新路由列表断言并补充 `GET /lark-bridge/tasks` 的正常返回、不可用态与跨源/非回环拒绝测试

**Checkpoint**: 后端元数据与活跃任务查询通道全部就绪，`pnpm format && pnpm check` 通过，提交 Phase 1 commit。

---

## Phase 2: User Story 1 & 2 - 卡片头部任务/会话行、实时名称与状态标签 (Priority: P1) 🎯 MVP

**Goal**: 通知卡片在顶部标题行下方常显「任务」行（`任务名称 任务id` 链接跳会话，已结束取消链接并显示「已结束」Tag）与「会话」行（`会话title 会话id` 链接跳会话，已归档取消链接并显示「已归档」Tag）。

**Independent Test**: 渲染包含活跃/已结束任务、活跃/已归档/未知会话、历史缺 `taskTitle` 与无独立会话标题等场景的 `NotifyCard`，验证文本、链接点击跳转与 Tag 展示。

- [ ] T007 [P] [US1] 在 `src/client/locales.ts` 新增 `notify.ended`（中文：`已结束`，英文：`Ended`）
- [ ] T008 [P] [US1] 在 `src/client/notify-node.ts` 扩展 `NotifyCardData` 新增可选字段 `taskTitle?: string`，从 `tool/result.meta.taskTitle` 读取非空字符串并兼容历史无 `taskTitle` 结果
- [ ] T009 [P] [US2] 在 `src/client/api.ts` 新增 `ActiveTaskSummary`、`ActiveTasksSnapshot` 类型与 `fetchActiveTasks(signal?: AbortSignal)`
- [ ] T010 [US2] 新增 `src/client/task-status-controller.ts`：实现按需轮询的 `TaskStatusController` 与 `useActiveTasks`（无订阅者时不轮询，首订阅时立即拉取并定时刷新，取消全部订阅或 `dispose` 时停止）
- [ ] T011 [US1] 更新 `src/client/index.ts`：创建共享 `TaskStatusController`（在卸载 effect 中 `dispose`），并通过 `NotifyCard` 槽位 `inject` 注入 `taskStatus` 与 `openSession`
- [ ] T012 [US1] 更新 `src/client/notify-card.tsx` 与 `src/client/notify-card.css`：
  - 将任务行与会话行移至顶部标题折叠行下方、正文分隔线上方（`<div class="dsh-lark-notify-header-meta">`），常显且独立于折叠按钮；
  - 「任务」行展示 `任务名称 任务id`（优先实时活跃任务标题，其次 `meta.taskTitle`，缺失时仅 `taskId`），未结束且关联会话可打开时为链接按钮点击跳转会话；已结束时取消链接样式并在行尾显示 `notify.ended` Tag；未结束但会话不可打开时不显示链接与已结束 Tag；
  - 「会话」行通过可选 `useSessions` 读取实时会话标题（优先 `title`，其次 `displayTitle`；若为空或等于 `sessionId` 则仅显示 `sessionId`，否则 `会话title 会话id`），活跃未归档为链接按钮点击跳转，已归档取消链接并显示 `notify.archived` Tag；
  - 文本模式与卡片模式一律默认展开（`useState(true)`）；
  - 底部 `<footer>` 仅保留附件列表（无附件时不渲染），折叠态保持常显；
  - 正文容器保持为唯一的 `data-text-interaction-source`
- [ ] T013 [P] [US1] 更新 `tests/notify-node.test.ts`：覆盖 `meta.taskTitle` 解析、空白忽略与历史记录兼容
- [ ] T014 [P] [US1] 更新 `tests/notify-card.test.ts`：覆盖头部任务行/会话行位置、名称+空格+id、点击跳转不改变展开态、已结束 Tag、已归档 Tag、任务活跃但会话归档、缺失名称与标题等于 id 回退、全部默认展开、底部仅保留常显附件 footer、正文唯一引用来源与英文回退
- [ ] T015 [P] [US2] 更新 `tests/client.test.ts`：覆盖 `TaskStatusController` 按需轮询/卸载清理、`NotifyCard` 槽位注入 `taskStatus` 与 `notify.ended` 字典键检查

**Checkpoint**: US1、US2 与 US3 的全部交互与测试通过，`pnpm format && pnpm check` 通过，提交 Phase 2 commit。

---

## Phase 3: Polish & Documentation（文档同步、构建与最终回归）

**Purpose**: 按宪章 III、IV、V 同步文档与 CHANGELOG，执行完整构建和 `test:dist` / package-pack 回归验证。

- [ ] T016 [P] 更新 `README.md` 与 `docs/how-it-works.md`：记录 `GET /lark-bridge/tasks` 路由、`taskTitle` 展示元数据、通知卡片默认展开、头部任务/会话行（名称 + id、已结束/已归档标签）与底部常显附件说明
- [ ] T017 检查 `CHANGELOG.md`（若仓库存在）按分支规则补充变更条目
- [ ] T018 运行 `pnpm format && pnpm full-check`，核验全部类型检查、lint、代码测试、tsdown 构建与 dist/package-pack 回归测试全部通过，提交 Phase 3 commit

---

## Dependencies & Execution Order

1. **Phase 1（Foundational）** 完成后再进入 **Phase 2（UI 与客户端状态）**，确保 `taskTitle` 与 `GET /lark-bridge/tasks` 契约先落地。
2. **Phase 2** 内部：`T007`、`T008`、`T009` 可并行；`T010` 依赖 `T009`；`T011` 与 `T012` 依赖 `T007`–`T010`；`T013`–`T015` 依赖对应实现。
3. **Phase 3（Polish）** 依赖 Phase 2 全部通过。

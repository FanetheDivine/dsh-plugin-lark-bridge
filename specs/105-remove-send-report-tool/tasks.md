---
description: "Task list for removing send_report tool injection and updating ask_user_question guidance"
---

# Tasks: 移除 send_report 工具注入并更新提问拦截指引

**Input**: Design documents from `/specs/105-remove-send-report-tool/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/prompts.md](./contracts/prompts.md), [quickstart.md](./quickstart.md)

**Tests**: 按宪章 II（测试同步），每个用户故事阶段同步更新对应测试，并在最终阶段运行全量质量与产物门禁。

**Organization**: 任务按用户故事分阶段组织；每个实施阶段对应一个独立 git commit，包含该阶段代码/文档/测试产出与对应 `[X]` 勾选。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件、无未完成前置依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`）

---

## Phase 1: User Story 1 — 移除 `send_report` 工具注入与统一 `progress` 自动上报 (Priority: P1) 🎯 MVP

**Goal**: 停止向任何会话注册或注入 `send_report` 工具，上报类型取消 `question` 分类统一按 `progress` 处理，简化 `TurnReporter` 自动上报链路。

**Independent Test**: 运行 `tests/lark-super-agent-index.test.ts`、`tests/managed-turn-report.test.ts`、`tests/lark-super-agent-reports.test.ts`、`tests/lark-super-agent-service.test.ts`，确认任意会话工具表均无 `send_report`，且轮次正常结束与接管补发统一以 `kind: 'progress'`、`origin: 'turn_end'` 投递。

- [X] T001 [US1] 删除 `src/lark-super-agent/managed/report-tool.ts`
- [X] T002 [US1] 更新 `src/lark-super-agent/managed/index.ts`：移除 `buildSendReportTool`、`AgentToolRegistry`、`ctx.tools.include`、工具可见性同步监听及无用的 `inject` 导出与 `Agent` 导入，更新顶部注释
- [X] T003 [US1] 更新 `src/lark-super-agent/index.ts`：移除 `export const inject = ['tools']` 及对应注释
- [X] T004 [P] [US1] 更新 `src/lark-super-agent/api.ts`：将 `REPORT_KINDS` 收缩为 `['progress'] as const`（`ReportKind = 'progress'`），`SendReportInput.kind` 改为可选并注明默认 `'progress'`，更新 `ReportOrigin` 注释保留 `'send_report'` 与 `'ask_intercept'` 兼容历史存档
- [X] T005 [US1] 更新 `src/lark-super-agent/reports.ts`：`validateReportInput` 缺省 `kind` 取 `'progress'`、仅接受 `REPORT_KINDS`（`['progress']`），去除校验错误信息中的 `send_report` 前缀
- [X] T006 [US1] 更新 `src/lark-super-agent/service.ts`：`sendReport` 默认 `origin` 改为 `'turn_end'`，缺省 `kind` 归为 `'progress'`，同步更新 `NOT_MANAGED_ERROR` 与注释
- [X] T007 [US1] 更新 `src/lark-super-agent/managed/turn-report.ts`：移除 `REPORT_TOOL = 'send_report'`、`TurnState.reported` 与 `tool/call` 抑制分支，保留正常结束与接管补发按会话串行去重逻辑
- [X] T008 [P] [US1] 更新 `tests/managed-turn-report.test.ts`：移除 `send_report` 抑制用例，验证正常轮次与接管补发统一以 `{ kind: 'progress', text }`、`origin: 'turn_end'` 投递
- [X] T009 [P] [US1] 更新 `tests/lark-super-agent-reports.test.ts` 与 `tests/lark-super-agent-service.test.ts`：同步 `REPORT_KINDS` 仅含 `['progress']`、缺省 `kind`/`origin` 与更新后的校验错误断言
- [X] T010 [US1] 更新 `tests/lark-super-agent-index.test.ts`：断言全局行不再注册 `send_report` 且不声明 `tools` 依赖，保留轮次自动上报、接管补发、失败通知与归档通知用例

**Checkpoint**: User Story 1 独立完成并通过对应单元测试，形成 Phase 1 commit。

---

## Phase 2: User Story 2 — 被管理会话 `ask_user_question` 拦截新英文指引 (Priority: P1)

**Goal**: 被管理会话调用 `ask_user_question` 时直接成功返回英文新指引，明确告知当前 turn 输出的最后一段文本将反馈给用户、提供充足背景和详细问题并结束 turn，且不提及 `send_report`；既有等待取消路径同步对齐。

**Independent Test**: 运行 `tests/managed-task-rules.test.ts`、`tests/managed-ask-guard.test.ts` 与 `tests/lark-super-agent-index.test.ts`，验证拦截结果、取消等待错误与一次提醒均为新英文文案、不含 `send_report`，且拦截后本轮正常结束自动上报最后一段文本。

- [X] T011 [US2] 更新 `src/lark-super-agent/managed/task-rules.ts`：按 `specs/105-remove-send-report-tool/contracts/prompts.md` 替换 `TASK_RULES_TEXT` 并更新文件注释
- [X] T012 [US2] 更新 `src/lark-super-agent/managed/ask-guard.ts`：按 `specs/105-remove-send-report-tool/contracts/prompts.md` 替换 `ASK_BLOCKED_ERROR` 并更新文件注释
- [X] T013 [P] [US2] 更新 `tests/managed-task-rules.test.ts`：验证新英文 `TASK_RULES_TEXT` 包含最后一段文本反馈用户、充足背景、详细问题、结束本轮与不重复调用要点，且不含 `send_report`
- [X] T014 [P] [US2] 更新 `tests/managed-ask-guard.test.ts` 与 `tests/lark-super-agent-index.test.ts` 的提问拦截用例：验证拦截直接返回新 `TASK_RULES_TEXT`、取消等待返回新 `ASK_BLOCKED_ERROR` 并排队一次提醒，以及拦截后模型输出正文结束轮次自动投递 `progress` 上报

**Checkpoint**: User Story 2 独立完成并通过对应单元测试，形成 Phase 2 commit。

---

## Phase 3: User Story 3 — 调度会话提示词与前端 `send_report` 上报卡片清理 (Priority: P2)

**Goal**: 更新 `SA-调度会话` 提示词与工具描述以适配统一 `progress` 自动上报，彻底删除前端 `send_report` 上报卡片、节点定义、样式与 `report.*` 文案，保持 `lark_notify` 卡片与配置页不受影响。

**Independent Test**: 运行 `tests/sa-dispatch.test.ts`、`tests/card-styles.test.ts`、`tests/client.test.ts` 与构建后的 `tests/client-bundle.test.ts`，确认调度提示词不含 `send_report` 且按正文判断 `waiting_user`，前端不再注册 `lark-report` / `lark-report-result`。

- [X] T015 [P] [US3] 更新 `src/sa-dispatch/prompt.ts`：按 `specs/105-remove-send-report-tool/contracts/prompts.md` 更新 `## Handle reports` 段落
- [X] T016 [P] [US3] 更新 `src/sa-dispatch/tools.ts`：按 `specs/105-remove-send-report-tool/contracts/prompts.md` 更新 `task_update.parameters.status.description` 与 `session_manage.description`
- [X] T017 [P] [US3] 更新 `tests/sa-dispatch.test.ts`：同步断言 `Handle reports` 与工具描述，确认不再出现 `send_report` 引导且覆盖正文状态判断与直接回复重发要求
- [X] T018 [P] [US3] 删除 `src/client/report-card.tsx`、`src/client/report-card.css`、`src/client/report-node.ts`、`tests/report-card.test.ts` 与 `tests/report-node.test.ts`
- [X] T019 [US3] 更新 `src/client/index.ts` 与 `src/client/locales.ts`：移除 `ReportCard`、`registerReportDefinition` 与 `lark-report` 槽位注册，移除 `zh`/`en` 中全部 12 个 `report.*` 字典键，更新顶部注释
- [X] T020 [P] [US3] 更新 `tests/card-styles.test.ts`、`tests/client.test.ts` 与 `tests/client-bundle.test.ts`：移除 `report-card.css`、`ReportCard`、`lark-report` 与 `lark-report-result` 断言，独立保留并验证 `NotifyCard`、`lark-notify-result` 与内联样式契约

**Checkpoint**: User Story 3 独立完成并通过对应单元测试，形成 Phase 3 commit。

---

## Phase 4: 文档同步、构建产物与全量门禁验证

**Purpose**: 按宪章 III 与 IV 同步更新技术文档并执行全量格式化、静态检查、测试与构建产物验证。

- [X] T021 [P] 更新 `docs/how-it-works.md`：移除 `send_report` 工具与上报卡片段落，更新被管理会话能力、提问拦截、轮次自动上报与调度会话状态判断说明
- [X] T022 [P] 更新 `docs/known-risks.md`：移除「上报卡片」小节与 `send_report` 引用，更新任务归类与结束、被管理会话与上报投递风险说明
- [X] T023 [P] 更新 `docs/development.md`：更新文件地图（移除 `report-card.tsx`、`report-node.ts` 与 `send_report` 说明）
- [X] T024 运行 `pnpm format && pnpm check && pnpm build`，确认类型检查、Biome 检查、代码测试、构建产物与产物契约测试全部通过

**Checkpoint**: 全部文档与门禁通过，形成 Phase 4 commit。

---

## Dependencies & Execution Order

- **Phase 1 (US1)**: 立即开始，构成 MVP，奠定无 `send_report` 与统一 `progress` 上报基础。
- **Phase 2 (US2)**: 依赖 Phase 1（避免 `tests/lark-super-agent-index.test.ts` 编辑冲突，且验证拦截后走统一 `progress` 自动上报）。
- **Phase 3 (US3)**: 与 Phase 2 源码互不重叠，按优先级在 Phase 2 后执行并独立提交。
- **Phase 4 (Polish)**: 依赖 Phases 1–3 全部完成，统一同步文档并执行全量 `pnpm format && pnpm check && pnpm build`。

## Implementation Strategy

- **MVP**: Phase 1 + Phase 2 即可完整满足「不再注入 `send_report`」与「拦截 `ask_user_question` 返回新英文指引」的核心需求。
- **Incremental Delivery**: 按 Phase 1 → Phase 2 → Phase 3 → Phase 4 顺序推进，每阶段验证对应测试后独立提交 commit。

---

description: "Task list for GUI card header-only hover and collapse hotzone refinement"
---

# Tasks: GUI 卡片 header 区域 hover 与收起热区调整

**Input**: Design documents from `/specs/087-card-header-hover/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`)
- Every phase corresponds to one git commit per `AGENTS.md`

## Phase 1: Setup & Spec Artifacts

**Purpose**: 固化规格、研究、数据模型、验证指南与任务清单

- [X] T001 确认 `specs/087-card-header-hover/spec.md`、`plan.md`、`research.md`、`data-model.md`、`quickstart.md`、`checklists/requirements.md` 与 `tasks.md` 完整一致且已记录 `Waived` 审查记录

---

## Phase 2: User Story 1 & 2 - 收窄卡片 hover 反馈至 header 热区 (Priority: P1) 🎯 MVP

**Goal**: 将 `ReportCard` 与 `NotifyCard` 的 hover 背景反馈严格限定在分隔线上方的 header 按钮区域，并让外框圆角裁切 header 背景；悬停或点击正文、附件或底部任务/会话区均保持静止且不切换折叠状态。

**Independent Test**: `tests/card-styles.test.ts`、`tests/report-card.test.ts` 与 `tests/notify-card.test.ts` 全部通过，证明两类卡片容器无 `:hover` 规则且设置 `overflow: hidden`，header 按钮拥有 `:hover` 背景令牌与过渡，点击非 header 区域不改变展开状态。

### Tests

- [ ] T002 [P] [US1] 更新卡片样式断言：校验 `.dsh-lark-report` 与 `.dsh-lark-notify` 无 `:hover` 规则、带 `overflow: hidden` 且无容器级 `transition: background-color`，校验 `.dsh-lark-report-head` 与 `.dsh-lark-notify-head` 拥有 `transition: background-color 0.1s`、`@media (hover: hover)` 下的 `:hover` 背景令牌及 `@media (prefers-reduced-motion: reduce)` 关闭过渡，修改 `tests/card-styles.test.ts`
- [ ] T003 [P] [US2] 在上报卡片交互测试中补充点击正文区（`.dsh-lark-report-body`）不改变展开状态的断言，修改 `tests/report-card.test.ts`

### Implementation

- [ ] T004 [P] [US1] 调整上报卡片样式：移除 `.dsh-lark-report:hover` 与容器级背景过渡，为 `.dsh-lark-report` 增加 `overflow: hidden`，将 `transition: background-color 0.1s`、`@media (hover: hover)` 下的 `:hover` 背景令牌及 `prefers-reduced-motion: reduce` 过渡关闭迁移至 `.dsh-lark-report-head`，更新顶部注释，修改 `src/client/report-card.css`
- [ ] T005 [P] [US1] 调整通知卡片样式：移除 `.dsh-lark-notify:hover` 与容器级背景过渡，为 `.dsh-lark-notify` 增加 `overflow: hidden`，将 `transition: background-color 0.1s`、`@media (hover: hover)` 下的 `:hover` 背景令牌及 `prefers-reduced-motion: reduce` 过渡关闭迁移至 `.dsh-lark-notify-head`，更新顶部注释，修改 `src/client/notify-card.css`
- [ ] T006 [P] [US1] 同步更新 `src/client/report-card.tsx` 与 `src/client/notify-card.tsx` 文件顶部注释，使描述与仅 header 悬停变色一致

**Checkpoint**: 运行 `pnpm run test:code` 验证 `tests/card-styles.test.ts`、`tests/report-card.test.ts` 与 `tests/notify-card.test.ts` 全部通过。

---

## Phase 3: Polish & Documentation Sync

**Purpose**: 同步机制文档、更新变更日志并运行完整质量与构建门禁

- [ ] T007 [P] 更新 `docs/how-it-works.md` 中通知卡片与上报卡片的悬停交互说明（仅悬停分隔线上方热区时切换背景色）
- [ ] T008 [P] 在 `CHANGELOG.md` 的 `## Unreleased` 下补充本次 GUI 卡片 header 悬停调整条目
- [ ] T009 运行 `pnpm format && pnpm check && pnpm build`，确认格式化、类型检查、biome、代码测试与构建产物测试全部通过

---

## Dependencies & Execution Order

- **Phase 1**: 无前置依赖，完成后提交 Phase 1 commit。
- **Phase 2**: 依赖 Phase 1；`T002`/`T003` 与 `T004`/`T005`/`T006` 均涉及独立文件，可并行执行，验证测试通过后提交 Phase 2 commit。
- **Phase 3**: 依赖 Phase 2；`T007`/`T008` 可并行执行，随后执行 `T009` 完整门禁验证并提交 Phase 3 commit。

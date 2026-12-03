# Tasks: 通知与上报正文支持「引用文本」

**Input**: Design documents from `specs/092-notify-body-quote/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/quote-source.md、quickstart.md

**Tests**: 按宪章 II 必须同步更新 `tests/`，故包含测试任务。

**Organization**: 三个阶段，每个阶段一次 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 与其他任务可并行（文件不同、无依赖）
- **[Story]**: 所属用户故事（US1/US2）；US3 的两组断言随各自卡片阶段提交，避免同一测试文件跨阶段

## Path Conventions

仓库根目录下单包布局：`src/`、`tests/`、`docs/`。

---

## Phase 1: 通知正文成为引用来源 (US1, US3)

**Goal**: 通知卡片展开后，正文可被宿主「引用文本」选中，卡片其余区域不进入来源。

**Independent Test**: `pnpm test:code -- notify-card` 通过，且渲染结果里只有 `.dsh-lark-notify-body` 带标记。

- [x] T001 [US1] 在 `src/client/notify-card.tsx` 给正文容器 `div.dsh-lark-notify-body` 加 `data-text-interaction-source=""`，并在文件头注释说明选区范围
- [x] T002 [US1] 在 `tests/notify-card.test.ts` 断言文本模式与展开的卡片模式正文容器带 `data-text-interaction-source`，收起时不出现，纯附件通知没有来源
- [x] T003 [US1] 在 `tests/notify-card.test.ts` 断言头部热区、任务行、会话行与附件行都不带 `data-text-interaction-source`，卡片根 `section` 也不带
- [x] T004 [US1] 运行 `pnpm test:code -- notify-card` 与 `pnpm typecheck`

**Checkpoint**: 通知正文具备引用来源标记，US1 与 US3 的通知部分可独立验证。

---

## Phase 2: 上报正文成为引用来源 (US2, US3)

**Goal**: 上报卡片展开后，正文同样可被引用，标题与文件行不进入来源。

**Independent Test**: `pnpm test:code -- report-card` 通过，且渲染结果里只有 `.dsh-lark-report-body` 带标记。

- [x] T005 [US2] 在 `src/client/report-card.tsx` 给正文容器 `div.dsh-lark-report-body` 加 `data-text-interaction-source=""`，并在文件头注释说明选区范围
- [x] T006 [US2] 在 `tests/report-card.test.ts` 断言展开的上报卡片正文容器带 `data-text-interaction-source`，收起后来源消失、再次展开恢复
- [x] T007 [US2] 在 `tests/report-card.test.ts` 断言标题行、任务简介与文件行都不带 `data-text-interaction-source`，卡片根 `section` 也不带
- [x] T008 [US2] 运行 `pnpm test:code -- report-card` 与 `pnpm typecheck`

**Checkpoint**: US1 与 US2 均可独立验证。

---

## Phase 3: 文档与门禁

**Goal**: 用户可见行为、卡片机制与宿主契约风险有据可查；门禁通过。

**Independent Test**: `pnpm format && pnpm check` 通过。

- [x] T009 更新 `docs/how-it-works.md` 的通知卡片段与上报卡片段：正文容器带宿主的选区来源标记，卡片其余区域在来源之外，引用按钮由宿主的引用插件提供
- [x] T010 [P] 更新 `README.md` 通知段：展开的通知卡片正文可选中后引用到输入框
- [x] T011 [P] 更新 `docs/known-risks.md` 的通知正文卡片段与上报卡片段：选区来源标记依赖宿主 DOM 契约，宿主改约定后正文回到浏览器原生选区
- [x] T012 在 `CHANGELOG.md` 增加本分支条目
- [x] T013 运行 `pnpm format && pnpm check`

**Checkpoint**: 全部验收标准可核对，分支可推送。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**：无依赖。
- **Phase 2**：与 Phase 1 独立（不同组件与测试文件）。
- **Phase 3**：依赖 Phase 1 与 Phase 2（文档描述定稿后的行为）。

### Within Each Phase

- T002、T003 依赖 T001；T004 依赖 T001 至 T003。
- T006、T007 依赖 T005；T008 依赖 T005 至 T007。

### Parallel Opportunities

- T001 与 T005 并行（不同组件文件）。
- T010 与 T011 并行（不同文档）。

---

## Implementation Strategy

### MVP

Phase 1 完成后，通知正文已可引用，构成用户提出的最小增量。

### Incremental Delivery

1. Phase 1 → commit：通知正文可引用。
2. Phase 2 → commit：上报正文可引用。
3. Phase 3 → commit：文档、CHANGELOG 与门禁完成。

### Notes

- 插件不注册选区交互，也不改输入框；按钮与插入格式归宿主的引用插件。
- 标记只写在正文容器上，卡片根元素保持不带标记。
- 本轮不做实机验证，按钮在真实 GUI 的出现由用户确认。
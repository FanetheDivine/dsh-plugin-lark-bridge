# Tasks: 通知卡片附件以会话样式在右侧打开

**Input**: Design documents from `specs/088-notify-attachment-link/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/notify-attachment-link.md、quickstart.md

**Tests**: 按宪章 II 必须同步更新 `tests/`，故包含测试任务。

**Organization**: 三个阶段，每个阶段一次 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 与其他任务可并行（文件不同、无依赖）
- **[Story]**: 所属用户故事（US1/US2/US3）

## Path Conventions

仓库根目录下单包布局：`src/`、`tests/`、`docs/`。

---

## Phase 1: 基础数据与字典

**Purpose**: 让卡片数据携带打开所需的原始路径，并提供可访问名称的字典键。阻塞后两个阶段。

- [ ] T001 [P] 在 `src/client/notify-node.ts` 把 `attachmentNamesOf` 改为保留调用参数里的原始路径：跳过非字符串、空白项与首尾空白，列表为空时不写字段；删除该处对 `fileNameOf` 的调用，更新 `NotifyCardData.attachments` 与 `NotifyArgs.attachments` 的注释为「原始路径」
- [ ] T002 [P] 在 `src/client/locales.ts` 新增字典键 `notify.openAttachment`，中文为 `打开附件`，英文为 `Open attachment`
- [ ] T003 在 `tests/notify-node.test.ts` 断言 `parseNotifyArgs` 保留 `reports/年度.md` 与 `C:\out\图.png` 两条原始路径、过滤空白项与非字符串、`buildNotifyNode` 产出的卡片数据带路径而非文件名（依赖 T001）

**Checkpoint**: `pnpm test:code -- notify-node` 通过。

---

## Phase 2: 附件链接与共享样式 (US1, US2)

**Goal**: 附件名成为链接按钮，点击在右侧栏打开；样式与会话链接一致。

**Independent Test**: 渲染含两个附件的卡片，两个按钮可聚焦，点击第二个只发出一次该附件路径的打开请求；样式规则显示两者共享同一组声明。

- [ ] T004 [US1] 在 `src/client/notify-card.tsx` 把附件行改为按钮列表：每个附件渲染 `<button type="button" class="dsh-lark-notify-attachment-link" data-dsh-lark-notify-attachment title={路径}>`，文本为 `fileNameOf(路径)`，`aria-label` 为 `<打开附件文案> <文件名>`，`onClick` 调用 `openFile?.(路径)`；组件新增可选属性 `openFile?: (path: string) => void`，`openFile` 缺席时按钮 `disabled`；在英文回退表补 `notify.openAttachment`
- [ ] T005 [US2] 在 `src/client/notify-card.css` 把 `.dsh-lark-notify-attachment-link` 并入 `.dsh-lark-notify-session-link` 已有的两条规则（基础声明与悬停），删除 `.dsh-lark-notify-attachment` 文本规则，并为禁用状态补 `cursor: default`（依赖 T004 的类名）
- [ ] T006 [P] [US1] 在 `tests/notify-card.test.ts` 断言：含两个附件时渲染两个 `data-dsh-lark-notify-attachment` 按钮、文本为文件名、`title` 为完整路径；点击第二个按钮只有一次调用且路径为第二个附件；不传 `openFile` 时两个按钮带 `disabled`；无附件时不渲染附件区；纯附件通知保留
- [ ] T007 [P] [US2] 在 `tests/card-styles.test.ts` 断言 `.dsh-lark-notify-attachment-link` 与会话链接出现在同一组规则中，包含主前景色与下划线，禁用状态使用默认光标
- [ ] T008 运行 `pnpm test:code -- notify-card card-styles` 与 `pnpm typecheck`

**Checkpoint**: US1 与 US2 均可独立验证，卡片在 GUI 中附件可点、样式一致。

---

## Phase 3: 文档、构建与实机验证 (US3)

**Goal**: 打开失败与历史通知的表现有据可查；用户可见行为变化同步文档；产物与实机链路确认。

**Independent Test**: `pnpm full-check` 通过；`pnpm build` 后在真实宿主点击附件看到右侧栏打开。

- [ ] T009 [US3] 更新 `docs/how-it-works.md` 的通知卡片段：附件行逐行渲染为链接按钮，点击调用宿主 `openFile` 在右侧栏打开，右栏自动展开并对同一文件去重聚焦，卡片数据保存原始路径
- [ ] T010 [P] [US3] 更新 `README.md` 通知段：附件名称为链接，点击在右侧打开该文件
- [ ] T011 [P] [US3] 更新 `docs/known-risks.md` 通知附件段：打开时文件可能已被移动或删除，失败由右侧预览呈现；未知扩展名按纯文本预览
- [ ] T012 在 `CHANGELOG.md` 增加本分支条目（push 前完成）
- [ ] T013 运行 `pnpm format && pnpm full-check`
- [ ] T014 运行 `pnpm build` 后在原生 DSH 点击附件，确认右侧栏打开、样式与会话链接一致、二次点击聚焦已有标签页

**Checkpoint**: 全部验收标准可核对，分支可推送。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**：无依赖，阻塞后续阶段。
- **Phase 2**：依赖 Phase 1（卡片数据带路径、字典键存在）。
- **Phase 3**：依赖 Phase 2（行为定稿后才能写文档）。

### Within Each Phase

- T003 依赖 T001；T005 依赖 T004；T008 依赖 T004 至 T007。
- T006 与 T007 可并行；T010 与 T011 可并行。

### Parallel Opportunities

- T001 与 T002 并行（不同文件）。
- T006 与 T007 并行（不同测试文件）。
- T010 与 T011 并行（不同文档）。

---

## Implementation Strategy

### MVP

Phase 1 与 Phase 2 完成后，附件已可点击在右侧打开且样式与会话链接一致，构成完整可用增量。

### Incremental Delivery

1. Phase 1 → commit：数据与字典就绪。
2. Phase 2 → commit：链接、打开行为与样式就绪。
3. Phase 3 → commit：文档、CHANGELOG 与验证完成。

### Notes

- 附件行不改变卡片折叠行为，折叠开关仍只在卡片头部。
- 附件路径原样交给宿主解析，插件不自行拼接文件地址。
- 上报卡片的文件行保持当前实现。
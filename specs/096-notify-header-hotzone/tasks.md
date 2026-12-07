# Tasks: lark_notify 卡片头部整区热区与链接悬停下划线

**Input**: Design documents from `/specs/096-notify-header-hotzone/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [quickstart.md](./quickstart.md)

**Tests**: 宪章 II 要求代码变更同步测试，全部阶段包含测试任务。

**Organization**: 按用户故事分阶段。仓库已是单包结构，无项目初始化内容，Setup 与 Foundational 并入阶段 1。每个阶段对应一个提交。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 不同文件且无未完成依赖，可并行
- **[Story]**: US1 / US2 / US3，对应 spec.md 的用户故事
- 路径为仓库相对路径

---

## Phase 1: 头部整区折叠热区 (Priority: P1) 🎯 MVP

**Goal**: `.dsh-lark-notify-header` 任意位置点击切换折叠，整块 header 统一悬停高亮；链接点击只跳转。

**Independent Test**: 挂载带任务/会话行的卡片，分别点击标题行、`任务`/`会话`标签、状态标签与行间空白，折叠状态每次都切换；点击链接调用 `openSession` 且折叠状态不变。

- [X] T001 运行 `pnpm test:code` 确认基线通过
- [X] T002 [US1] 在 `src/client/notify-card.tsx` 把折叠 `onClick` 从 `.dsh-lark-notify-head` 上移到 `.dsh-lark-notify-header`，标题行按钮保留 `aria-expanded` 与 `aria-label`，去掉按钮自身 `onClick`
- [X] T003 [US1] 在 `src/client/notify-card.tsx` 为任务链接与会话链接的 `onClick` 增加 `event.stopPropagation()`，保留 `openSession` 调用
- [X] T004 [P] [US1] 在 `src/client/notify-card.css` 给 `.dsh-lark-notify-header` 增加 `cursor: pointer` 与 `transition: background-color 0.1s`，在 `@media (hover: hover)` 内新增 `.dsh-lark-notify-header:hover` 背景 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))`，删除 `.dsh-lark-notify-head:hover` 背景规则，`prefers-reduced-motion: reduce` 块改为关闭 header 过渡
- [X] T005 [P] [US1] 在 `tests/card-styles.test.ts` 更新通知卡片热区断言：header 承载 `cursor`、过渡与 hover 背景，`.dsh-lark-notify-head:hover` 不再存在，卡片容器仍无 hover 与 `padding`
- [X] T006 [US1] 在 `tests/notify-card.test.ts` 新增用例：点击 `[data-dsh-lark-notify-header-meta]`、「任务」标签、「已结束」标签与标题行按钮都切换 `data-expanded`；点击任务/会话链接只调用 `openSession` 不改折叠态
- [X] T007 [US1] 运行 `pnpm format && pnpm check` 并提交阶段 1

**Checkpoint**: 头部整区可点、悬停整块高亮，链接跳转不误折叠。

---

## Phase 2: 链接悬停下划线 (Priority: P1)

**Goal**: 任务/会话链接默认无下划线、悬停出现下划线，键盘焦点用焦点环；附件链接保持常显下划线。

**Independent Test**: 检查 `notify-card.css` 的规则归属与媒体查询；行为上链接仍是按钮且只跳转。

- [X] T008 [US2] 在 `src/client/notify-card.css` 拆开 `.dsh-lark-notify-session-link` 与 `.dsh-lark-notify-attachment-link` 的共用声明：共用块去掉 `text-decoration: underline`，附件链接单独保留常显下划线
- [X] T009 [US2] 在 `src/client/notify-card.css` 把会话链接下划线放入 `@media (hover: hover)` 的 `.dsh-lark-notify-session-link:hover`，并新增 `.dsh-lark-notify-session-link:focus-visible` 焦点环（`--dsw-focus-ring-width`、`--dsw-focus-ring-color` 回退 `--dsw-alias-state-business-primary`，`outline-offset: 1px`）
- [X] T010 [US2] 在 `tests/card-styles.test.ts` 更新「附件链接与会话链接共用同一组声明与同款悬停表现」用例：共用块不含下划线，会话链接悬停规则含下划线且位于 `@media (hover: hover)` 内，附件链接基础规则含下划线，会话链接 `:focus-visible` 含 `--dsw-focus-ring`
- [ ] T011 [US2] 运行 `pnpm format && pnpm check` 并提交阶段 2

**Checkpoint**: 下划线只在悬停出现，触屏无悬停时链接无下划线。

---

## Phase 3: 只读文本边界 (Priority: P2)

**Goal**: 任务已结束、会话已归档或会话未知时，文本无链接样式且点击按热区折叠。

**Independent Test**: 渲染只读场景，断言无链接类名、无状态误标，点击文本切换折叠状态。

- [ ] T012 [US3] 在 `tests/notify-card.test.ts` 新增用例：任务已结束与会话已归档卡片中，点击只读任务/会话文本切换 `data-expanded` 且不调用 `openSession`
- [ ] T013 [P] [US3] 在 `tests/card-styles.test.ts` 断言 `.dsh-lark-notify-session-id` 规则不含 `text-decoration`
- [ ] T014 [US3] 运行 `pnpm format && pnpm check` 并提交阶段 3

**Checkpoint**: 只读文本不误导为可跳转，热区行为一致。

---

## Phase 4: 文档与发布验证

**Purpose**: 同步用户可见行为与机制文档，回归构建产物。

- [ ] T015 [P] 在 `README.md` 更新通知卡片的交互描述：整块 header 可点击折叠，任务/会话链接悬停出现下划线并跳转
- [ ] T016 [P] 在 `docs/how-it-works.md` 更新通知卡片段落：折叠热区为整块 header，链接悬停下划线与只读文本行为
- [ ] T017 [P] 在 `CHANGELOG.md` 的 `[Unreleased]` 增加一条本次交互变更
- [ ] T018 运行 `pnpm build && pnpm test:dist` 验证构建产物与包装测试
- [ ] T019 运行 `pnpm format && pnpm check` 并提交阶段 4
- [ ] T020 按 [quickstart.md](./quickstart.md) 在 DSH GUI 实机核对六项场景

---

## Dependencies & Execution Order

- **Phase 1**: 无依赖，先做，建立折叠热区与链接阻断。
- **Phase 2**: 依赖 Phase 1 的链接阻断与 header 结构。
- **Phase 3**: 依赖 Phase 1 的热区行为。
- **Phase 4**: 依赖前三个阶段完成。
- 阶段内测试任务与实现任务同文件时串行，`[P]` 任务可在不同文件并行。

## Parallel Example: Phase 1

```text
T004 notify-card.css 热区样式  ┃  T005 tests/card-styles.test.ts 断言  ┃  T006 tests/notify-card.test.ts 用例
```

T002 与 T003 同在 `notify-card.tsx`，串行执行；T004~T006 分属不同文件，可并行。

## Implementation Strategy

先完成阶段 1 验证 MVP：头部整区折叠可用、链接不误折叠。阶段 2 补视觉约定，阶段 3 收紧边界，阶段 4 同步文档并回归构建。

## Notes

- 每个阶段一个提交，提交说明使用 `feat(notify)` / `test(notify)` / `docs(notify)` 前缀。
- 测试先行时先确认新断言失败，再改实现。
- 实机核对无法自动化的悬停效果由 T020 完成。
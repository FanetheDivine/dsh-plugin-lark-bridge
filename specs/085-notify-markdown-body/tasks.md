# Tasks: 通知正文渲染 Markdown

**Input**: Design documents from `specs/085-notify-markdown-body/`

**Prerequisites**: [plan.md](./plan.md)、[spec.md](./spec.md)、[research.md](./research.md)、[data-model.md](./data-model.md)、[contracts/lark-cli-notify-call.md](./contracts/lark-cli-notify-call.md)

**Tests**: 规格要求代码变更同步测试（宪章 II），每个故事都包含测试任务。

**Organization**: 按用户故事分组，每个故事可独立实现与验证。`tasks.md` 的每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（US1 / US2 / US3）
- 每个任务给出确切文件路径

## Path Conventions

单包结构：`src/` 服务端与浏览器代码，`tests/` 测试，`docs/` 机制文档。

## Phase 1: Setup

- [X] T001 在 `worktrees/085-notify-markdown-body` 执行 `pnpm install`，确认依赖就绪
- [X] T002 执行 `pnpm test:code`，记录改动前基线结果

## Phase 2: Foundational

无跨故事共享前置。字典键属于 US1，卡片构建函数属于 US3。

## Phase 3: User Story 1 - GUI 通知卡片正文按 Markdown 渲染 (P1)

**Goal**: 通知卡片正文按 Markdown 渲染，样式与上报正文一致。

**Independent Test**: 渲染含标题、列表、加粗、行内代码与代码块的通知卡片，断言正文区出现对应元素，且内边距、顶部 0.5px 分隔线、主前景色与上报正文一致。

**Commit**: `feat: 通知卡片正文按 Markdown 渲染`

- [X] T003 [P] [US1] 在 `src/client/locales.ts` 的 `zh` 与 `en` 中新增 `notify.copy`（复制/Copy）、`notify.copied`（已复制/Copied）、`notify.footnotes`（脚注/Footnotes）
- [X] T004 [US1] 在 `src/client/notify-card.tsx` 用 `MarkdownText`（`variant="compact"`）替换 `{text}` 纯文本，`labels` 用 `useMemo([t])` 构造 `code.copyLabel`、`code.copiedLabel`、`footnotes`，写法与 `src/client/report-card.tsx` 一致
- [X] T005 [P] [US1] 在 `src/client/notify-card.css` 让 `.dsh-lark-notify-body` 与 `.dsh-lark-report-body` 对齐：`min-width: 0`、`padding: 8px 14px 12px`、`border-top: 0.5px solid var(--dsw-alias-border-l2)`、`color: var(--dsw-alias-label-primary)`、`overflow-wrap: anywhere`，删除 `white-space: pre-wrap`，并新增 `.dsh-lark-notify-body > [data-markdown-variant="compact"] { color: var(--dsw-alias-label-primary) }`
- [X] T006 [P] [US1] 在 `tests/notify-card.test.ts` 把正文断言改为 Markdown 结构：标题、列表、代码块、加粗各自成为对应元素；移除「保留换行」断言；保留正文区点击不改变 `data-expanded` 的断言
- [X] T007 [P] [US1] 在 `tests/card-styles.test.ts` 断言 `.dsh-lark-notify-body` 的内边距、分隔线、前景色与 `.dsh-lark-report-body` 一致，存在 compact 变体覆盖规则，且不再包含 `white-space: pre-wrap`
- [X] T008 [US1] 执行 `pnpm format && pnpm check && pnpm test:code`，提交本阶段（按 `tasks.md` 的阶段边界）

## Phase 4: User Story 2 - 飞书文本通知按 Markdown 显示 (P2)

**Goal**: 文本模式通知以 post 富文本发出，飞书渲染 Markdown。

**Independent Test**: 调用 `lark_notify` 文本模式，断言 CLI 参数为 `--markdown -`，stdin 内容为正文或「任务名 + 空行 + 正文」；`reply_to` 时改用 `+messages-reply --markdown -`。

**Commit**: `feat: 文本模式通知改用 --markdown 发送`

- [X] T009 [US2] 在 `src/tools.ts` 把 `outgoingOf` 的文本分支改为 `type: 'post'`，发送参数用 `['--markdown', '-']`；存在任务名时 stdin 内容为 `${taskLabel}\n\n${text}`
- [X] T010 [US2] 在 `tests/tools.test.ts` 更新文本模式断言：参数为 `--markdown`、`+messages-reply --markdown` 用于回复、含 `task_id` 时 stdin 为「任务名 + 空行 + 正文」；删除按 15 000 字符切分多条文本的旧断言
- [X] T011 [US2] 执行 `pnpm format && pnpm check && pnpm test:code`，提交本阶段

## Phase 5: User Story 3 - 超长通知改发卡片 (P3)

**Goal**: 文本模式正文超过 15 000 字符时改发无折叠面板的正文卡片。

**Independent Test**: 断言超过 15 000 字符时 CLI 参数为 `--msg-type interactive`，卡片 `body.elements` 只有一个 `markdown` 元素、无 `collapsible_panel`，`header.title.content` 为正文首个非空行的单行截断（最多 200 字符）；体积超限时在段落边界拆多张，标题带「（i/n）」。

**Commit**: `feat: 超长文本通知改发正文卡片`

- [ ] T012 [US3] 在 `src/notify-card.ts` 为卡片构建增加无折叠面板的选项：`body.elements` 直接放 `{ tag: 'markdown', content }`，`header.title.content` 取正文首个非空行压成单行、超过 200 字符截到 199 字符加 `…`；保留现有 `collapsible_panel` 行为的默认路径与 `pack` 拆分、`CARD_BYTE_LIMIT` 预算、「（i/n）」标题
- [ ] T013 [US3] 在 `src/tools.ts` 用 `MAX_MESSAGE_CHARS` 判定：文本模式正文（含任务名首行）字符数超过上限时按 T012 的卡片发送，未超过时按 US2 的 post 发送
- [ ] T014 [P] [US3] 在 `tests/notify-card-builder.test.ts` 覆盖无面板卡片的标题截断（含首行为空、长首行）、`taskLabel` 写入 `header.subtitle`、超过单张上限的拆分与「（i/n）」
- [ ] T015 [P] [US3] 在 `tests/tools.test.ts` 断言超过 15 000 字符时改发 `--msg-type interactive`、卡片结构与首行标题，`reply_to` 时首张用 `+messages-reply`
- [ ] T016 [US3] 执行 `pnpm format && pnpm check && pnpm test:code`，提交本阶段

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T017 [P] 在 `docs/how-it-works.md` 更新 `lark_notify` 段落：文本模式改用 `--markdown`、超长改发无面板卡片、GUI 正文按 Markdown 渲染；同步 `README.md` 的工具能力描述
- [ ] T018 [P] 在 `CHANGELOG` 补本次变更条目
- [ ] T019 执行 `pnpm format && pnpm check && pnpm test:code && pnpm build`，提交本阶段

## Dependencies

- US1（Phase 3）独立：只改浏览器卡片、样式与字典。
- US2（Phase 4）独立：只改 `src/tools.ts` 的文本分支与测试。
- US3（Phase 5）依赖 US2 的 `outgoingOf` 结构（T009）。
- 文档（Phase 6）依赖三个故事完成。

## Parallel Example: User Story 1

```text
T003 字典键、T005 样式、T006 组件测试、T007 样式测试可同时进行；
T004 组件实现与 T003 有键名依赖，先完成 T003。
```

## Implementation Strategy

1. MVP：先完成 US1，GUI 立刻看到 Markdown 正文。
2. 再完成 US2，飞书文本通知开始渲染。
3. 最后完成 US3，超长通知改发卡片。
4. 每个阶段一个 commit，阶段收尾跑 `pnpm format && pnpm check && pnpm test:code`。

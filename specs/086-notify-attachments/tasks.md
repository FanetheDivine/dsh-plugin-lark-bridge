# Tasks: 通知发送附件

**Input**: Design documents from `specs/086-notify-attachments/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: 任务按用户故事分组，每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（US1、US2、US3、US4）
- 描述中含确切文件路径

## Phase 1: Setup

**Purpose**: 建立可运行的工作区基线

- [ ] T001 在 worktree 根目录执行 `pnpm install`，确认依赖链接完成
- [ ] T002 运行 `pnpm check` 与 `pnpm test:code`，确认改动前基线通过

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 附件解析与 CLI 交付能力，任一用户故事都依赖它

- [ ] T003 [P] 新建 `src/attachments.ts`：导出 `MAX_NOTIFY_ATTACHMENTS = 10`、`MAX_IMAGE_BYTES`、`MAX_FILE_BYTES`、`IMAGE_EXTENSIONS`，以及 `resolveAttachment(raw, workspace)` 与 `resolveAttachments(list, workspace)`，按 data-model 的顺序解析：先 `join(workspace, raw)`，再 `~` 展开与 `toHostWorkspacePath`，两步都失败返回 `attachment-not-found`
- [ ] T004 [P] 新建 `tests/attachments.test.ts`：覆盖工作区相对命中、完整路径命中、工作区优先、`~` 展开、Windows 风格与 `/c/...` 归一化、目录、缺失路径、图片与文件形态、10 MB 与 30 MB 上限、11 个附件被拒
- [ ] T005 `src/cli.ts`：`RunOptions` 与 `defaultRunner` 增加 `cwd`，透传给 `spawn`
- [ ] T006 `src/cli.ts`：`createSpawnSpec` 在 Windows 上对不含 `"`、`%`、`!`、`^`、`&`、`|`、`<`、`>` 与换行的 token 加双引号，末尾反斜杠加倍；含上述字符时仍报 `unsafe-arg`
- [ ] T007 `tests/cli-process.test.ts`：断言 `cwd` 传入 spawn，中文与空格 token 被引号包裹，危险 token 仍抛 `unsafe-arg`

**Checkpoint**: 附件解析与 CLI 交付可独立测试

---

## Phase 3: User Story 1 - 把本地文件与图片发到飞书私聊 (Priority: P1)

**Goal**: `lark_notify` 接受 `attachments`，正文之后按顺序逐条发送图片与文件

**Independent Test**: 调用 `sendNotification` 带一张图片与一个文件，断言三次 CLI 调用的参数、cwd 与结果字段

- [ ] T008 [P] [US1] `tests/tools.test.ts`：新增附件用例——图片与文件各一条消息、正文在前、顺序一致、结果带 `attachmentCount` 与 `messageIds`
- [ ] T009 [US1] `src/tools.ts`：`NOTIFY_ARGS_SCHEMA` 增加 `attachments: string[]`，`text` 改为可选；`text` 与 `attachments` 同时缺失时报 `invalid-args`
- [ ] T010 [US1] `src/tools.ts`：`sendNotification` 在发送前调用 `resolveAttachments`，把附件按形态追加到 `Outgoing` 列表，附件项携带 `cwd` 与文件名
- [ ] T011 [US1] `src/tools.ts`：`Outgoing` 发送分支支持 `--image` / `--file`，结果补 `attachmentCount` 与 `messageIds`
- [ ] T012 [US1] `tests/tool-schema.test.ts`：断言新 schema 仍可被宿主无损克隆，`text` 可选、`attachments` 为字符串数组

**Checkpoint**: US1 可独立验证

---

## Phase 4: User Story 2 - 附件跟随任务与回复引用 (Priority: P2)

**Goal**: 带 `task_id` 与 `reply_to` 时附件沿用同一上下文

**Independent Test**: 断言任务解析先于附件发送，`reply_to` 下每条附件都走 `+messages-reply`

- [ ] T013 [P] [US2] `tests/tools.test.ts`：新增任务与回复用例——`task_id` 解析失败时不发任何消息；`reply_to` 下正文与附件都用 `--message-id`
- [ ] T014 [US2] `src/tools.ts`：把 `reply_to` 与 `task_id` 应用到附件消息，附件失败时错误码沿用 `send-failed` / `reply-failed`

**Checkpoint**: US1 与 US2 均可独立验证

---

## Phase 5: User Story 3 - GUI 卡片呈现附件 (Priority: P3)

**Goal**: 通知卡片在任务行下方逐行列出附件文件名，纯附件通知也产出卡片

**Independent Test**: 渲染含两个附件的卡片，断言两行文件名存在且顺序一致

- [ ] T015 [P] [US3] `tests/notify-node.test.ts`：断言参数中的 `attachments` 被解析成文件名，无正文但有附件时产出卡片
- [ ] T016 [P] [US3] `tests/notify-card.test.ts`：断言附件行渲染、标签文案、无附件时外观不变
- [ ] T017 [US3] `src/client/notify-node.ts`：`NotifyCardData` 增加 `attachments`，`parseNotifyArgs` 提取文件名，`buildNotifyNode` 放宽产出条件
- [ ] T018 [US3] `src/client/notify-card.tsx` 与 `src/client/notify-card.css`：在任务行下方逐行渲染附件名，新增 `data-dsh-lark-notify-attachment` 标记与样式
- [ ] T019 [US3] `src/client/locales.ts`：新增 `notify.attachments` 字典键，`zh` 与 `en` 同步

**Checkpoint**: 三个用户故事都可独立验证

---

## Phase 6: User Story 4 - 不可用附件在发送前被拒 (Priority: P3)

**Goal**: 校验失败时不发出任何消息，部分发送失败时给出已发条数与补发提示

**Independent Test**: 用不存在路径调用，断言 CLI 未被调用、结果为失败

- [ ] T020 [P] [US4] `tests/tools.test.ts`：新增拒发用例——路径缺失、指向目录、超过上限、超过 10 个都零调用；部分失败返回 `sentCount` 与 `firstMessageId`
- [ ] T021 [US4] `src/tools.ts`：拒发错误码与说明文案，部分失败文案覆盖附件

**Checkpoint**: 四个用户故事全部可独立验证

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 模型可发现性、文档与门禁

- [ ] T022 [P] `src/reminder.ts`：提醒补一条附件用法
- [ ] T023 [P] `tests/reminder.test.ts`：断言提醒含附件说明
- [ ] T024 [P] `src/tools.ts`：工具描述补附件参数与用法
- [ ] T025 [P] `README.md`：工具说明补附件
- [ ] T026 [P] `docs/how-it-works.md`：`lark_notify` 段落补附件发送流程
- [ ] T027 [P] `docs/known-risks.md`：补附件限制（路径解析、体积上限、Windows 文件名、任意路径外发风险）
- [ ] T028 `CHANGELOG.md`：增加 Unreleased 条目
- [ ] T029 运行 `pnpm format && pnpm check && pnpm test:code`，按 quickstart 复核场景

---

## Dependencies & Execution Order

- Phase 1 立即开始。
- Phase 2 依赖 Phase 1 完成，阻塞全部用户故事。
- Phase 3 依赖 Phase 2；Phase 4、Phase 5、Phase 6 依赖 Phase 3。
- Phase 7 依赖全部用户故事完成。
- 每个阶段完成后提交一次。

### Parallel Opportunities

- T003 与 T004 可并行（源码与测试分开写，插桩前先失败）。
- T008 与 T009 可并行（测试与 schema）。
- T015、T016 可并行。
- T022 至 T027 可并行。

## Implementation Strategy

### MVP First

Phase 1 → Phase 2 → Phase 3 完成即具备「发送图片与文件」的可用能力，可先行验收。

### Incremental Delivery

Phase 4 让附件进入任务与引用上下文；Phase 5 补齐 GUI 记录；Phase 6 补齐拒发与部分失败的说明；Phase 7 收尾文档与门禁。
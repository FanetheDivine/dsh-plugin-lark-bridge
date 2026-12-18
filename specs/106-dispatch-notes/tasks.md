---
description: "Task list for 106-dispatch-notes (调度会话笔记系统)"
---

# Tasks: 调度会话笔记系统

**Input**: Design documents from `specs/106-dispatch-notes/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/dispatch-notes-tools.md`, `quickstart.md`

**Tests**: 宪章原则 II 要求代码变更同步新增与更新测试，且 `D-005` 要求真实 DSH 宿主实机验证。

## Phase 1: Foundational — 调度笔记持久化台账、任务归档联动与服务接口

**Purpose**: 建立 `dispatch-notes.json` 结构化台账、zod 校验、原子写入与限定路径 git 提交，`endTask` / `restoreTask` 关联 `task_note` 自动归档与恢复联动，以及 `LarkSuperAgentService` 接口。

- [X] T001 [P] 在 `src/lark-super-agent/ids.ts` 新增 `createNoteId`（生成 `note-yyyyMMddHHmmss-4hex`，校验小写十六进制后缀并防同进程碰撞）
- [X] T002 [P] 在 `src/lark-super-agent/api.ts` 新增 `DISPATCH_NOTE_KINDS`（`'pending_task' | 'task_note' | 'global_note'`）、`DispatchNote`、`CreateDispatchNoteInput`、`UpdateDispatchNoteInput`、`DispatchNotesListResult` 与 `LarkSuperAgentService` 的 `listDispatchNotes` / `addDispatchNote` / `updateDispatchNote` / `removeDispatchNote` 方法声明
- [X] T003 在 `src/lark-super-agent/notes.ts` 实现 `DISPATCH_NOTES_FILE`（`dispatch-notes.json`）、`ARCHIVED_TASK_NOTES`（`notes.json`）、`readDispatchNotesState`（含 `version: 1`、字段约束与重复 id 校验，异常按 `invalid: true` 降级）与 `NotesStore` 的 `createDispatchNote`、`updateDispatchNote`、`removeDispatchNote`、`listDispatchNotes`（串行队列、原子写盘、限定路径 git 提交；`task_note` 必填且校验未结束 `taskId`，`workspaceId` 仅允许 `pending_task`；更新时可选字段传空串清空）
- [X] T004 在 `src/lark-super-agent/notes.ts` 扩展 `endTask` 与 `restoreTask`：`endTask` 将该任务关联的 `task_note` 迁入 `archive/<taskId>/notes.json` 并随任务一起提交（`dispatch-notes.json` 损坏时不阻断归档）；`restoreTask` 在 `archive/<taskId>/notes.json` 存在时先校验有效性及 id 冲突再迁回 `dispatch-notes.json`（历史无文件时静默跳过）
- [X] T005 在 `src/lark-super-agent/service.ts` 为 `SuperAgentService` 实现 `listDispatchNotes`（支持按 `kind` / `taskId` 过滤）、`addDispatchNote`、`updateDispatchNote`、`removeDispatchNote`，并透传 `noteId` 测试构造选项
- [X] T006 [P] 在 `tests/lark-super-agent-notes.test.ts` 补充调度笔记台账读写、三类约束校验、空串清空可选字段、损坏容错、`endTask` 迁移与 `restoreTask` 恢复（含无笔记历史归档与 id 冲突保护）测试
- [X] T007 [P] 在 `tests/lark-super-agent-service.test.ts` 补充 `SuperAgentService` 调度笔记增删改查过滤及 `restoreSession` 恢复关联笔记的集成测试

**Checkpoint**: 调度笔记持久化、任务归档/恢复联动与服务层测试全部通过。

---

## Phase 2: User Story 1, 2, 3 — 调度专属工具与系统提示词规则 (Priority: P1) 🎯 MVP

**Goal**: 让 `SA-调度会话` 具备 `dispatch_note_*` 四个专用工具与清晰的系统提示词规则，完整支持待建任务（US1）、任务级特殊要求与延迟指令迁入笔记（US2）、以及 429 等失败通知的笔记优先覆盖策略（US3）。

**Independent Test**: 挂载 `sa-dispatch` 子行验证 4 个工具的注册、参数校验、契约转换与错误反馈，并验证 `SA_DISPATCH_PROMPT` 覆盖待建任务、任务级特殊要求与延迟指令、429 笔记优先规则、隔离边界与 `AGENTS.md` 分工。

- [X] T008 [US1] [US2] [US3] 在 `src/sa-dispatch/tools.ts` 注册 `dispatch_note_list`、`dispatch_note_add`、`dispatch_note_update`、`dispatch_note_remove` 四个工具（严格按 `contracts/dispatch-notes-tools.md` 校验参数并在非法调用时抛出 `ToolArgsError`，输出 JSON 文本）
- [X] T009 [US1] [US2] [US3] 在 `src/sa-dispatch/prompt.ts` 更新 `SA_DISPATCH_PROMPT`：
  - `Respond to the user` 将 `dispatch_notes_snapshot` 加入非用户消息块；
  - `Answer questions about DSH yourself` 与 `Choose tasks` 明确笔记查询、增删改查属于调度元操作且不新建任务，并引导关联已有 `pending_task`；
  - `Start a task` 增加待建任务（`pending_task`）的暂存、触发创建与结清规则；
  - `Add messages to a task` 将任务级特殊要求、延迟指令与给调度会话的说明统一改用 `dispatch_note_add(kind="task_note")`，`task_update add_message` 仅记录发往任务会话的用户消息；
  - `Handle reports` 要求先查 `dispatch_note_list` 核对任务级要求、延迟指令与依赖该任务的 `pending_task`；
  - `Other messages from the service` 调整 `task_session_failure` 为「先查 `dispatch_note_list`，匹配笔记规则优先执行（单任务优先于全局），无匹配笔记沿用默认保守流程；重试仅发任务下一步指令，禁止泄露 429 或失败背景」；
  - `Notes` 明确 `dispatch-notes.json` 仅由 `dispatch_note_*` 维护、快照自动注入时机，以及 `AGENTS.md` 仅用于跨会话长期稳定偏好
- [X] T010 [US1] [US2] [US3] 在 `tests/sa-dispatch.test.ts` 更新工具列表、Mock 服务与既有提示词断言，并新增 4 个 `dispatch_note_*` 工具契约测试及 US1/US2/US3 提示词规则测试

**Checkpoint**: 调度工具与提示词规则测试全部通过，可独立完成待建任务、单任务要求与 429 规则闭环。

---

## Phase 3: User Story 4 — 新建会话与压缩后自动快照注入 (Priority: P2)

**Goal**: 在调度会话新建或经历上下文压缩后自动注入一次 `<dispatch_notes_snapshot>`，常规未压缩轮次不重复注入，空台账不注入，且与桥接提醒、任务日志保持正确排序。

**Independent Test**: 通过 `agent/pre-step` 模拟新建调度会话、后续普通轮次、上下文压缩（表层替换/`replaceGeneration` 递增）、空台账、非调度会话与请求失败重注，验证注入行为与消息顺序。

- [X] T011 [P] [US4] 在 `src/lark-super-agent/blocks.ts` 新增 `dispatchNotesSnapshot` 块渲染函数（转义属性与闭合标签，附带 `dispatch_note_list` 按需查询说明）
- [X] T012 [US4] 新增 `src/lark-super-agent/managed/dispatch-notes-injector.ts`，导出 `DISPATCH_NOTES_SOURCE_KIND`（`'lark-dispatch-notes'`）、`surfaceHasDispatchNotes`、`isDispatchNotesMessage` 与 `DispatchNotesInjector`（表层缺失且存在活跃笔记时注入一次；空台账不注入并记录 `replaceGeneration`；压缩表层替换后再次注入一次）
- [X] T013 [US4] 在 `src/lark-super-agent/managed/index.ts` 注册 `DispatchNotesInjector` 的 `agent/pre-step` 钩子，将快照插入在桥接提醒之后、第一条 `<lark-message>` 之前
- [X] T014 [P] [US4] 在 `src/reminder.ts` 更新 `BRIDGE_REMINDER`（补充「笔记快照块」为非用户消息）并更新 `installReminderGuard` 插入点，确保桥接提醒位于 `lark-dispatch-notes` 之前
- [X] T015 [P] [US4] 在 `tests/lark-super-agent-blocks.test.ts` 补充 `dispatchNotesSnapshot` 渲染与 XML 转义测试
- [X] T016 [P] [US4] 新增 `tests/managed-dispatch-notes.test.ts`，覆盖新建调度会话自动注入、常规轮次不重复注入、压缩后重新注入、空台账不注入及同代次新增不误注、请求失败重试注入、非调度会话跳过与桥接提醒/日志块顺序
- [X] T017 [P] [US4] 在 `tests/reminder.test.ts` 更新 `BRIDGE_REMINDER` 文案断言并补充 `lark-dispatch-notes` 插入顺序测试

**Checkpoint**: 自动快照注入链路及所有单元测试通过。

---

## Phase 4: Polish — 文档同步、全量检查与真实宿主实机验证

**Purpose**: 按宪章同步归属文档与变更记录，通过全部格式化/静态检查/构建/打包测试，并在真实 DSH 宿主上完成端到端实机验证。

- [ ] T018 [P] 更新 `docs/how-it-works.md`（工具组成表、调度笔记与 429 覆盖机制、新建/压缩自动快照注入、调度工作区存储表及 `endTask`/`session_restore` 联动）
- [ ] T019 [P] 更新 `README.md`（在「关于调度会话」一节简洁说明调度笔记能力，遵守宪章 README 规则）与 `CHANGELOG.md`（新增本分支变更条目）
- [ ] T020 运行 `pnpm format && pnpm check && pnpm build && pnpm test:dist` 验证代码格式、类型、lint、全量单测与构建产物新鲜度
- [ ] T021 加载 `real-device-test` 技能在真实 DSH 宿主执行端到端实机验证（验证 `SA-调度会话` 注册 4 个 `dispatch_note_*` 工具、提示词规则、笔记增删改查落盘与 git 提交及会话加载链路），并输出 `specs/106-dispatch-notes/real-device-report.md`

---

## Dependencies & Execution Order

- **Phase 1 (Foundational)** -> BLOCKS Phase 2 与 Phase 3。
- **Phase 2 (US1/US2/US3)** 与 **Phase 3 (US4)** 均依赖 Phase 1；按顺序执行并分别提交清晰阶段 commit。
- **Phase 4 (Polish)** 依赖 Phase 1-3 全部完成。

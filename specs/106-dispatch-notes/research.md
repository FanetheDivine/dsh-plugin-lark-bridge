# Research: 调度会话笔记系统

**Feature**: `feat/106-dispatch-notes` | **Date**: 2026-12-19

## 研究项与结论

### 1. 笔记台账持久化与并发写入

- **Decision**: 在 `src/lark-super-agent/notes.ts` 的 `NotesStore` 中扩展调度笔记台账 `dispatch-notes.json`（`version: 1`），复用现有的 `zod` 校验、`atomicWriteJson`、`runSerial` 工作区串行队列与 `commitFilesInQueue` 限定路径 git 提交。
- **Rationale**: `message-task-status.json` 与 `workspaces.json` 已共享同一工作区的串行锁与 git 提交队列。将 `dispatch-notes.json` 纳入同一 `NotesStore`，可确保 `endTask` 归档任务与迁移任务级笔记、`restoreTask` 恢复任务与恢复归档笔记在同一次串行锁和同一次 git 提交内完成，杜绝并发竞态与半写状态。
- **Alternatives Considered**:
  - 独立 `DispatchNotesStore` 类：若不共享 `runSerial` 与 `commitFilesInQueue`，任务归档/恢复会拆成两次提交并引入跨文件不一致风险。

### 2. 笔记唯一标识格式

- **Decision**: 在 `src/lark-super-agent/ids.ts` 扩展 `createNoteId`，生成 `note-yyyyMMddHHmmss-4hex`（正则 `/^note-\d{14}-[0-9a-f]{4}$/`），复用进程内碰撞防护与可注入随机源。
- **Rationale**: 与现有 `createTaskId`（`task-yyyyMMddHHmmss-4hex`）和 `createReportId`（`report-yyyyMMddHHmmss-6hex`）完全一致，按时间可读排序，支持确定性测试。
- **Alternatives Considered**:
  - 随机 UUID：可读性差，不利于飞书消息与日志中人工核对。

### 3. 任务归档与恢复联动

- **Decision**: 仅 `task_note` 绑定 `taskId`（创建时校验目标 `taskId` 存在于未结束任务台账中）。`endTask` 将该任务关联的 `task_note` 写入 `archive/<taskId>/notes.json` 并从 `dispatch-notes.json` 移除，纳入同一次 git 提交；`restoreTask` 在 `archive/<taskId>/notes.json` 存在时将其迁回 `dispatch-notes.json`（先校验无 id 冲突），历史无该文件时静默跳过。`pending_task` 与 `global_note` 不绑定 `taskId`，不受单任务归档影响。
- **Rationale**: 满足 `D-004` 的自动联动要求；同时避免等待某任务完成后才创建的 `pending_task` 在前置任务结束时被误归档。
- **Alternatives Considered**:
  - 允许 `pending_task` 填 `taskId` 并特殊排除归档：易导致 `task_id` 过滤歧义；通过 `trigger` 描述依赖更清晰。

### 4. 新建会话与压缩后的自动快照注入

- **Decision**: 新增 `src/lark-super-agent/managed/dispatch-notes-injector.ts`，在全局 `lark-super-agent` 行的 `agent/pre-step` 钩子中按 `session.surface.nodes` 检测是否已有 `source.kind === 'lark-dispatch-notes'` 消息。表层缺失且存在活跃笔记时注入一次 `<dispatch_notes_snapshot>`；空台账时不注入并记录当前 `surface.replaceGeneration` 以避免同代次常规轮次新增笔记后立即意外注入；压缩导致表层替换后再次自动注入一次。同步更新 `src/reminder.ts` 的插入点，确保桥接提醒排在 `lark-dispatch-notes` 之前。
- **Rationale**: 与 `reminder.ts` 的表层补注和 `task-log-injector.ts` 的 `agent/pre-step` 注入保持同一架构；严格满足 `D-002`（仅新建与压缩后注入一次、空台账不注入、不修改 `sa-dispatch` 子行无 `agent/pre-step` 监听的既有约束）。
- **Alternatives Considered**:
  - 每次 `pre-step` 都注入：增加常规轮次 token 占用，违背 `D-002`。
  - 在 `sa-dispatch` 子行注册 `agent/pre-step`：破坏 `tests/sa-dispatch.test.ts` 中 `sa-dispatch` 不直接监听 `agent/pre-step` 的边界分工。

### 5. 工具注册与命名契约

- **Decision**: 在 `src/sa-dispatch/tools.ts` 新增四个调度专属工具：`dispatch_note_list`、`dispatch_note_add`、`dispatch_note_update`、`dispatch_note_remove`，经 `LarkSuperAgentService` 代理到 `NotesStore`，结果渲染为 JSON 文本。可选字符串字段（`workspace_id`、`trigger`、`message_id`）在 `dispatch_note_update` 中传空串 `""` 表示清空。
- **Rationale**: 与 `task_update`、`task_end`、`workspace_note_set`、`workspace_note_remove` 保持一致的命名、参数校验（`ToolArgsError`）与输出渲染风格；用空串清空可选字段避免跨模型提供商对 `null` 联合类型 schema 的兼容差异。
- **Alternatives Considered**:
  - 合并成单一 `dispatch_note` 动作分发工具：参数组合复杂，模型易传错必填项。

### 6. 系统提示词与 429 失败处理规则

- **Decision**: 更新 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`：
  - 将 `dispatch_notes_snapshot` 加入非用户消息块列表；
  - 将延迟指令、任务特殊要求与给调度会话的说明统一改由 `dispatch_note_add(kind="task_note")` 记录，`task_update(add_message)` 只保留发往任务会话的用户消息；
  - 在「Start a task」补充待建任务（`pending_task`）的暂存与触发创建流程；
  - 在「Handle reports」要求核对 `dispatch_note_list` 中的任务级笔记、关联待建任务与全局规则；
  - 在「Other messages from the service」将 `task_session_failure` 调整为「先查 `dispatch_note_list`，有匹配失败/429 策略时按笔记执行（单任务优先于全局），无匹配笔记时沿用默认（置 `failed`、通知一次、等用户要求才重试）」，并重申重试文本禁止泄露 429/失败背景；
  - 在「Answer questions about DSH yourself」「Choose tasks」「Notes」明确 `dispatch-notes.json` 工具维护方式与 `AGENTS.md`（长期通用偏好）的职责边界。
- **Rationale**: 完整覆盖 `D-001` 至 `D-004` 并消除旧提示词中 `task.messages` 混杂与 429 硬性阻断问题。

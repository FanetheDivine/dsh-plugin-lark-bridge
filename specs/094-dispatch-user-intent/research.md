# Research: 调度会话识别用户意图与带前置条件的延迟指令

**Feature**: `094-dispatch-user-intent` | **Date**: 2026-12-03

## 1. 现状根因分析

- **Decision**: 定位 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT` 中 `## Add messages to a task` 第 58–60 行是导致提前转发的根因，并在 `## Add messages to a task`、`## Handle reports` 与 `## Other messages from the service` 三处做最小增量修订。
- **Rationale**:
  1. `## Add messages to a task` 现有条文将用户消息二分为「给任务会话的指令（A request to do, change, add, or answer something is）」与「给调度会话的备注」，并对指令一律要求「append it with task_update, then deliver it with session_send」。因此带时间或条件前置的指令（如「等它验证完毕后再发收尾五步」）被归为指令并立刻触发 `session_send`。
  2. `## Handle reports` 第 72 行虽要求读取 `message-task-status.json`，但未要求核对是否存在等待该事件触发的挂起条件指令。
  3. `## Other messages from the service` 的 `task_session_failure` 未说明轮次失败时如何处理挂起条件指令。
- **Alternatives Considered**:
  - 在插件代码层新增 `pendingInstructions` 字段或专用工具：违反「不改代码逻辑」约束，也增加台账 schema 变更成本。
  - 仅在 `## Add messages to a task` 补一句禁止提前发：缺少 `## Handle reports` 与 `task_session_failure` 的核对闭环，跨轮或压缩后容易漏发或重复发送。

## 2. 防漏发与防重发机制

- **Decision**: 复用 `task_update(add_message)` 与 `message-task-status.json` 的 `messages` 数组持久化待发指令及其状态（`pending until X`、发出后记录 `sent`、用户取消/修改时记录更新），并要求每次处理上报或失败通知时读取 `message-task-status.json` 核对未发出的待办条件指令。
- **Rationale**:
  1. 不改动任何代码逻辑、工具定义或 JSON schema。
  2. `## Handle reports` 已有「Read the task entry in message-task-status.json」硬规则，天然能抵抗多轮对话与 30% 阈值压缩导致的上下文遗忘。
  3. 仅发送待发指令正文 Y 本身，不向任务会话泄露调度挂起标记，兼容「Write only the task itself into a task session」约束。
- **Alternatives Considered**:
  - 写入调度工作区 `AGENTS.md`：会污染跨任务长期记忆并引入额外 git 提交噪音，也不符合单任务生命周期。

## 3. 兼容性与同步范围

- **Decision**: 保持 `SA_DISPATCH_PROMPT` 15 个 `##` 小节标题顺序、英文祈使句风格、平铺 `- ` 列表格式及全部既有测试断言兼容；同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 并运行 `pnpm build` 与 `pnpm format && pnpm check`。
- **Rationale**: 与仓库宪章原则 II/III/IV 及近期纯提示词变更（`082-dispatch-rewrite-rule`、`089-dispatch-task-log-rule`）完全一致。

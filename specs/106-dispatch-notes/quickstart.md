# Quickstart & Verification Guide: 调度会话笔记系统

**Feature**: `feat/106-dispatch-notes` | **Date**: 2026-12-19

## 前置条件

- 位于 worktree `worktrees/106-dispatch-notes`，已安装依赖（`pnpm install`）。
- 本机安装 `git` 且配置测试提交身份（测试文件通过 `GIT_CONFIG_*` 自动配置）。

## 自动化验证命令

```sh
pnpm format
pnpm check
pnpm build
pnpm test:dist
```

## 核心验证场景

1. **台账读写与校验（`tests/lark-super-agent-notes.test.ts`）**
   - 创建 `pending_task`、`task_note`（校验未结束 `taskId`）、`global_note`，核对 `dispatch-notes.json` 持久化与 git 提交。
   - 更新标题、正文与可选字段（含空串清空）；删除既有与不存在笔记。
   - `task_note` 引用不存在或已归档 `taskId` 时报错拒绝；`pending_task`/`global_note` 误传 `taskId` 报错拒绝。
   - `dispatch-notes.json` 损坏或重复 id 时，`readDispatchNotesState` 返回 `invalid: true` 与空列表，`update`/`remove` 报明确校验错，`add` 覆盖恢复，`endTask` 不被阻断。
2. **任务归档与恢复联动（`tests/lark-super-agent-notes.test.ts` 与 `tests/lark-super-agent-service.test.ts`）**
   - `endTask` 将该任务关联的 `task_note` 迁入 `archive/<taskId>/notes.json` 并从 `dispatch-notes.json` 移除，同时保留 `pending_task`、`global_note` 与其他任务的 `task_note`。
   - `session_restore` / `restoreTask` 将 `archive/<taskId>/notes.json` 恢复回 `dispatch-notes.json`；历史无归档笔记时正常恢复；存在 id 冲突时拒绝覆盖。
3. **新建会话与压缩后自动快照注入（`tests/managed-dispatch-notes.test.ts`）**
   - 有活跃笔记的新建调度会话在首次 `pre-step` 自动注入一次 `<dispatch_notes_snapshot>`，位于桥接提醒之后、第一条 `<lark-message>` 之前。
   - 未发生压缩的后续轮次不再重复注入。
   - 模拟上下文压缩（表层清空或 `replaceGeneration` 递增）后，下一次 `pre-step` 重新自动注入一次最新活跃笔记快照。
   - 空台账时不注入快照；同代次常规轮次新增笔记后不立即重复注入，直到下一次压缩再注入。
   - 非调度会话不注入快照。
4. **工具与提示词契约（`tests/sa-dispatch.test.ts`、`tests/reminder.test.ts`）**
   - `SA-调度会话` 注册 `dispatch_note_list`、`dispatch_note_add`、`dispatch_note_update`、`dispatch_note_remove`，参数转换与错误校验准确。
   - `SA_DISPATCH_PROMPT` 覆盖待建任务、任务级特殊要求与延迟指令（迁出 `task_update add_message`）、429 笔记优先覆盖默认规则、单任务优先于全局、隔离边界与 `AGENTS.md` 分工。
   - `BRIDGE_REMINDER` 将笔记快照块列为非用户消息，且插入顺序保证桥接提醒排在 `lark-dispatch-notes` 之前。
5. **真实 DSH 宿主端到端实机验证（`real-device-test`）**
   - 构建并在真实 DSH 宿主加载当前 worktree 插件。
   - 验证 `SA-调度会话` 工具表包含 4 个 `dispatch_note_*` 工具且系统提示词包含新笔记规则。
   - 实际触发笔记增删改查工具与 `dispatch-notes.json` 持久化/git 提交，验证会话压缩或新会话注入链路正常。

# 实机测试报告 0.4.23 feat/106-dispatch-notes

## 环境

- 宿主版本：0.3.0-rc.1
- profile：`rdt-106-dispatch-notes`（测试结束后已清理）
- 平台：Windows
- 驱动方式：宿主 `runProfile` + `sessionController.create({ agentPreset: 'sa-dispatch' })` + mock provider，隔离 `DSH_HOME` 桥接状态与临时调度工作区

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件、`lark-super-agent` 与 `SA-调度会话` 预设已激活且 dist 哈希一致 | PASS | 主行 fiber 状态为 2；`larkSuperAgent` 服务暴露 `addDispatchNote` 等方法；名册含 `sa-dispatch` 且无 `broken`；已安装 `dist/sa-dispatch.mjs` 哈希（`76ba4d04eb10`）与仓库构建产物一致 |
| B1 调度会话携带 4 个调度笔记工具且系统提示包含待建任务、任务级笔记与 429 规则 | PASS | 请求携带 38 项工具，`dispatch_note_list`、`dispatch_note_add`、`dispatch_note_update`、`dispatch_note_remove` 各出现 1 次；系统提示消息包含 `kind: "pending_task"`、`task_note over global_note`、`dispatch_notes_snapshot` 与 `AGENTS.md only for long-term stable conventions` |
| B2 真实对话调用 `dispatch_note_add`/`list`/`update`/`remove` 并落盘提交 git | PASS | 通过工具调用创建 `pending_task`（`note-20261219054819-5c5f`）与 `global_note`（`note-20261219054820-98c0`），`dispatch_note_update` 以空串清除 `trigger` 并更新标题，`dispatch_note_list` 返回 2 条有效笔记；`dispatch-notes.json` 落盘且生成 git 提交 `lark-super-agent: update dispatch note note-20261219054819-5c5f`；`dispatch_note_remove` 成功删除待建任务 |
| B3 新建调度会话自动注入一次 `<dispatch_notes_snapshot>`，常规第二轮不重复注入 | PASS | 新建 `SA-调度会话` 首轮消息自动包含 `<dispatch_notes_snapshot>` 与活跃的 `429 retry rule` 笔记；第二轮常规对话表层快照数保持 1 条，未重复注入 |
| B4 `task_note` 随 `task_end` 自动归档至 `archive/<taskId>/notes.json` 并从活跃台账移除 | PASS | 为任务 `task-20261219054824-7ee0` 绑定 `task_note`（`note-20261219054825-8d86`）后在对话中调用 `task_end(completed)`，活跃台账该任务笔记清空，`archive/task-20261219054824-7ee0/notes.json` 落盘并保存对应条目 |

## 浏览器流程

本次变更不涉及前端 UI 界面改动，未运行浏览器流程。

## 发现的问题

无插件缺陷。所有 5 项实机后端用例全部通过。

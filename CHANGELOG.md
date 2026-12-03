# Changelog

## Unreleased

- 调度会话系统提示词新增带时间/条件前置的延迟指令处理规则：禁止在前置条件达成前提前转发给任务会话，改为经 `task_update add_message` 持久化记录并在收到任务上报或轮次失败时核对 `message-task-status.json` 决定触发、继续等待或向用户确认。

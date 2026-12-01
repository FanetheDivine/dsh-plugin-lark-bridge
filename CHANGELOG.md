# Changelog

## Unreleased

- 「调度会话」配置页按「普通任务」和「复杂任务」两个分组配置各自的模型与预设（移除单一 `taskPreset`，新增 `commonTaskPreset` 与 `complexTaskPreset`），两个预设菜单均排除 `sa-dispatch`；`session_create` 按 `task_type` 同时解析对应模型与预设，并新增可选 `agent_preset` 显式覆盖参数。
- `SA-调度会话` 提示词要求转发用户消息时可为表达清晰适当重写，禁止添加用户未描述的内容或扩充用户提问与请求的范围。
- `session_manage` 接管会话时读取宿主会话标题作为任务初始标题，标题缺失时用会话 id；调度提示词要求基于该标题生成任务名并用 `task_update` 写入。

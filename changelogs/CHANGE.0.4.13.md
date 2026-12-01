# Changelog

## [0.4.13] - 2026-12-01

## Unreleased

- 「调度会话」配置页按「普通任务」和「复杂任务」两个分组配置各自的模型与预设（移除单一 `taskPreset`，新增 `commonTaskPreset` 与 `complexTaskPreset`），两个预设菜单均排除 `sa-dispatch`；`session_create` 按 `task_type` 同时解析对应模型与预设，并新增可选 `agent_preset` 显式覆盖参数。
- `SA-调度会话` 提示词要求转发用户消息时可为表达清晰适当重写，禁止添加用户未描述的内容或扩充用户提问与请求的范围。
- `session_manage` 接管会话时读取宿主会话标题作为任务初始标题，标题缺失时用会话 id；调度提示词要求基于该标题生成任务名并用 `task_update` 写入。
- 随包安装的 `dsh-plugin-meta-tools` 升级到 `0.1.8`，`SA-调度会话` 的 `meta-tools` 子行开启它新增的 `list_models`、`session_model` 与 `list_presets`，开关键名为 `session_switch_model`。
- `SA-调度会话` 只注册调度专属工具，`list_models`、`session_model` 与 `list_presets` 由 meta-tools 提供；调度提示词要求按名称指定预设时先读 `list_presets` 取 id。
- `lark_notify` 正文改为 Markdown 渲染：DSH 通知卡片与飞书私聊都显示标题、列表、粗体、代码块与链接；`text` 模式改用 `--markdown` 发送；正文超过 15 000 字符时改发正文铺开、标题取首行的卡片。

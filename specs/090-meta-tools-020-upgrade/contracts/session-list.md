# Contract: session_list（meta-tools 0.2.0）

**Feature**: `specs/090-meta-tools-020-upgrade/spec.md` | **Date**: 2026-12-02

本契约描述上游 `dsh-plugin-meta-tools@0.2.0` 的 `session_list` 工具接口，作为实机验证的断言依据。本插件不实现、不包装该工具，只随包安装并由 `meta-tools` 行注册。

## 参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `workspace_id` | string | 只列该工作区记账的会话；省略列全部 |
| `cwd` | string | 只列记录工作目录等于该绝对路径的会话 |
| `session_id` | string | 会话 id 的大小写不敏感子串；命中主会话或其任一 subagent |
| `title` | string | 存储标题的大小写不敏感子串；省略列全部 |
| `limit` | integer | 最多返回会话数，1-100，默认 20 |
| `titles` | boolean | 读取存储标题，默认 true；传入 `title` 时总是读取 |
| `include_archived` | boolean | 包含已归档会话 |

`query` 参数在 0.2.0 移除，标题筛选改用 `title`。

## 行为

- 按创建时间倒序返回会话，含 id、标题、工作目录。
- 排除调用方会话；subagent 归并到主会话。
- `session_id` 命中 subagent 时返回它的主会话。
- `session_id` 与 `title` 都忽略大小写，先裁前后空白；非字符串与空串视为未提供。
- 标题匹配扫描最新若干会话，超出上限时返回说明，建议加 `workspace_id`、`cwd` 或 `session_id` 收窄。

## 实机断言

- 调度会话工具表含 `session_list` 一项，参数 schema 含 `session_id` 与 `title`，不含 `query`。
- 传入 `title` 片段只返回标题命中的会话。
- 传入 `session_id` 片段只返回 id 命中的会话，命中 subagent 时返回主会话。
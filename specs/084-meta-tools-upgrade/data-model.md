# Data Model: 采用 meta-tools 0.1.8 的模型与预设工具

**Feature**: `specs/084-meta-tools-upgrade/spec.md` | **Date**: 2026-12-01

本变更没有新增持久化数据。以下为受影响的配置结构与会话期集合。

## meta-tools 行开关

`cordis.patch.yml` 中 `preset-sa-dispatch` 的 `meta-tools` 子行配置，十四个布尔字段。

| 字段 | 值 | 说明 |
| --- | --- | --- |
| `workspace_list` | `true` | 工作区列表 |
| `workspace_create` | `true` | 注册工作区 |
| `workspace_remove` | `true` | 移除工作区 |
| `workspace_rename` | `true` | 重命名工作区 |
| `session_list` | `true` | 会话列表 |
| `session_get` | `true` | 会话日志导出 |
| `session_create` | `false` | 由 `sa-dispatch` 覆写，避免同名重复注册 |
| `session_stop` | `true` | 取消轮次 |
| `session_send` | `true` | 投递消息 |
| `session_pin` | `true` | 置顶会话 |
| `session_archive` | `true` | 归档会话 |
| `list_models` | `true` | 模型目录 |
| `session_switch_model` | `true` | 切换会话模型；键名与工具名 `session_model` 不同 |
| `list_presets` | `true` | 预设名册 |

校验规则：

- 字段名 MUST 与上游 `TOOL_CONFIG_KEYS` 一致。
- 十四个字段 MUST 全部出现，测试按整份对象断言。
- `session_create` MUST 保持 `false`。

## 工具表

`SA-调度会话` 的工具名集合。

| 来源 | 工具名 |
| --- | --- |
| `meta-tools` 子行 | `workspace_list`、`workspace_create`、`workspace_remove`、`workspace_rename`、`session_list`、`session_get`、`session_stop`、`session_send`、`session_pin`、`session_archive`、`list_models`、`session_model`、`list_presets` |
| `sa-dispatch` 子行 | `session_create`、`task_update`、`task_end`、`session_manage`、`session_unmanage`、`session_restore`、`workspace_note_set`、`workspace_note_remove` |
| 主行全局工具 | `lark_notify` |

状态转换：

- `meta-tools` 行开关热重载 → 该组工具注销后按新开关注册。
- `session_create` 关闭 meta-tools 的版本 → 只注册 `sa-dispatch` 的覆写版本。

## 依赖条目

`package.json` 的 `dependencies` 与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。

| 位置 | 值 |
| --- | --- |
| `dependencies["dsh-plugin-meta-tools"]` | `0.1.8` |
| `minimumReleaseAgeExclude` 条目 | `dsh-plugin-meta-tools@0.1.8` |

校验规则：

- 两处版本 MUST 相同。
- 依赖版本由 `tests/package-pack.test.ts` 断言，README 与 `docs/how-it-works.md` 的依赖说明 MUST 指向同一版本。